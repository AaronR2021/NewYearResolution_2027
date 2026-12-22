-- A calendar date can contain more than one sleep period, for example
-- a 1:00 bedtime and a later nap that starts the same morning.
alter table public.sleep_logs
  drop constraint if exists sleep_logs_user_sleep_date_unique;

create or replace function public.get_daily_summary(target_date date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  tz text := public.owner_calendar_timezone();
  workout_row public.morning_workouts%rowtype;
  gym_row public.gym_attendance%rowtype;
  sleep_minutes integer;
  sleep_complete boolean := false;
  sleep_bedtime timestamptz;
  sleep_wake timestamptz;
  sleep_phone_off boolean;
  sleep_sessions jsonb;
begin
  if target_date is null then
    raise exception 'target_date is required';
  end if;

  select
    coalesce(sum(
      case
        when bedtime_at is not null and wake_at is not null and wake_at > bedtime_at
          then floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer
        else 0
      end
    ), 0),
    bool_or(bedtime_at is not null and wake_at is not null and wake_at > bedtime_at),
    min(bedtime_at),
    max(wake_at),
    bool_or(phone_off),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', id,
        'bedtime_at', bedtime_at,
        'wake_at', wake_at,
        'phone_off', phone_off,
        'duration_minutes', case
          when bedtime_at is not null and wake_at is not null and wake_at > bedtime_at
            then floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer
          else null
        end,
        'complete', bedtime_at is not null and wake_at is not null and wake_at > bedtime_at
      )
      order by bedtime_at nulls last, wake_at nulls last, created_at
    ), '[]'::jsonb)
  into sleep_minutes, sleep_complete, sleep_bedtime, sleep_wake, sleep_phone_off, sleep_sessions
  from public.sleep_logs
  where sleep_date = target_date;

  if sleep_sessions = '[]'::jsonb then
    sleep_minutes := null;
  elsif not sleep_complete then
    sleep_minutes := null;
  end if;

  select * into workout_row
  from public.morning_workouts
  where activity_date = target_date
  limit 1;

  select * into gym_row
  from public.gym_attendance
  where attendance_date = target_date
  limit 1;

  return jsonb_build_object(
    'date', target_date,
    'timezone', tz,
    'sleep', case
      when sleep_sessions = '[]'::jsonb then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', 'recorded',
        'bedtime_at', sleep_bedtime,
        'wake_at', sleep_wake,
        'phone_off', sleep_phone_off,
        'duration_minutes', sleep_minutes,
        'complete', coalesce(sleep_complete, false),
        'sessions', sleep_sessions
      )
    end,
    'morning_workout', case
      when workout_row.id is null then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', case when workout_row.completed then 'completed' else 'not_completed' end,
        'activity_description', workout_row.activity_description
      )
    end,
    'gym', case
      when gym_row.id is null then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', case when gym_row.attended then 'attended' else 'not_attended' end,
        'duration_minutes', gym_row.duration_minutes,
        'notes', gym_row.notes
      )
    end,
    'habits', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'habit_id', habits.id,
          'name', habits.name,
          'status', coalesce(habit_logs.status, 'not_recorded')
        )
        order by habits.name
      )
      from public.habits
      left join public.habit_logs
        on habit_logs.habit_id = habits.id
       and habit_logs.activity_date = target_date
    ), '[]'::jsonb),
    'career_minutes', public.activity_minutes_for_range(target_date, target_date, 'career'),
    'startup_minutes', public.activity_minutes_for_range(target_date, target_date, 'startup'),
    'combined_minutes', public.activity_minutes_for_range(target_date, target_date, null),
    'activities', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', activities.id,
          'workstream', activities.workstream,
          'title', activities.title,
          'description', activities.description,
          'notes', activities.notes,
          'duration_minutes', activities.duration_minutes,
          'started_at', activities.started_at,
          'ended_at', activities.ended_at,
          'is_milestone', activities.is_milestone
        )
        order by activities.started_at nulls last, activities.created_at
      )
      from public.activities
      where activities.activity_date = target_date
         or (
           activities.started_at is not null
           and activities.ended_at is not null
           and activities.started_at < ((target_date + 1)::timestamp at time zone tz)
           and activities.ended_at > (target_date::timestamp at time zone tz)
         )
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.period_summary(range_start date, range_end date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  sleep_avg numeric;
  sleep_nights integer;
  gym_days integer;
  habit_completed integer;
  habit_logged integer;
begin
  select
    avg(day_minutes),
    count(*)
  into sleep_avg, sleep_nights
  from (
    select sleep_date, sum(duration_minutes) as day_minutes
    from public.v_sleep_complete
    where sleep_date between range_start and range_end
    group by sleep_date
  ) as daily_sleep;

  select count(*)
  into gym_days
  from public.gym_attendance
  where attendance_date between range_start and range_end
    and attended = true;

  select
    count(*) filter (where status = 'completed'),
    count(*)
  into habit_completed, habit_logged
  from public.habit_logs
  where activity_date between range_start and range_end;

  return jsonb_build_object(
    'start_date', range_start,
    'end_date', range_end,
    'timezone', public.owner_calendar_timezone(),
    'sleep_average_minutes', sleep_avg,
    'sleep_nights', sleep_nights,
    'sleep_status', case when sleep_nights = 0 then 'not_recorded' else 'recorded' end,
    'gym_attended_days', gym_days,
    'habit_consistency', case
      when habit_logged = 0 then null
      else round((habit_completed::numeric / habit_logged::numeric), 4)
    end,
    'habit_status', case when habit_logged = 0 then 'not_recorded' else 'recorded' end,
    'career_minutes', public.activity_minutes_for_range(range_start, range_end, 'career'),
    'startup_minutes', public.activity_minutes_for_range(range_start, range_end, 'startup'),
    'combined_minutes', public.activity_minutes_for_range(range_start, range_end, null)
  );
end;
$$;
