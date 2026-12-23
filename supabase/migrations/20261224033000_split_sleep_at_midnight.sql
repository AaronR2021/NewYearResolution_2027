-- Website daily sleep totals use the owner calendar day.
-- Sleep that crosses local midnight is split across those dates.
-- Multiple portions on the same date are added together.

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
  break_minutes integer;
  break_sessions jsonb;
begin
  if target_date is null then
    raise exception 'target_date is required';
  end if;

  with day_sessions as (
    select
      sleep_logs.id,
      case
        when sleep_logs.wake_at is not null then clipped.clipped_start
        else sleep_logs.bedtime_at
      end as bedtime_at,
      case
        when sleep_logs.wake_at is not null then clipped.clipped_end
        else null
      end as wake_at,
      sleep_logs.phone_off,
      case
        when sleep_logs.wake_at is not null
          then floor(extract(epoch from (clipped.clipped_end - clipped.clipped_start)) / 60)::integer
        else null
      end as duration_minutes,
      sleep_logs.wake_at is not null as complete,
      sleep_logs.created_at
    from public.sleep_logs
    left join lateral public.clip_interval_to_local_date(
      sleep_logs.bedtime_at,
      sleep_logs.wake_at,
      target_date,
      tz
    ) as clipped on sleep_logs.wake_at is not null
    where (
        sleep_logs.wake_at is not null
        and clipped.clipped_end > clipped.clipped_start
        and floor(extract(epoch from (clipped.clipped_end - clipped.clipped_start)) / 60)::integer >= 1
      )
      or (
        sleep_logs.wake_at is null
        and (timezone(tz, sleep_logs.bedtime_at))::date = target_date
      )
  )
  select
    coalesce(sum(duration_minutes) filter (where complete), 0),
    bool_or(complete),
    min(bedtime_at),
    max(wake_at),
    bool_or(phone_off),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', id,
        'bedtime_at', bedtime_at,
        'wake_at', wake_at,
        'phone_off', phone_off,
        'duration_minutes', duration_minutes,
        'complete', complete
      )
      order by bedtime_at, created_at
    ), '[]'::jsonb)
  into sleep_minutes, sleep_complete, sleep_bedtime, sleep_wake, sleep_phone_off, sleep_sessions
  from day_sessions;

  if sleep_sessions = '[]'::jsonb then
    sleep_minutes := null;
  elsif not sleep_complete then
    sleep_minutes := null;
  end if;

  select
    coalesce(sum(
      case
        when ended_at is not null and ended_at > started_at
          then floor(extract(epoch from (ended_at - started_at)) / 60)::integer
        else 0
      end
    ), 0),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', id,
        'started_at', started_at,
        'ended_at', ended_at,
        'reason', reason,
        'duration_minutes', case
          when ended_at is not null and ended_at > started_at
            then floor(extract(epoch from (ended_at - started_at)) / 60)::integer
          else null
        end,
        'complete', ended_at is not null and ended_at > started_at
      )
      order by started_at, created_at
    ), '[]'::jsonb)
  into break_minutes, break_sessions
  from public.breaks
  where break_date = target_date;

  if break_sessions = '[]'::jsonb then
    break_minutes := null;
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
    'breaks', case
      when break_sessions = '[]'::jsonb then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', 'recorded',
        'duration_minutes', break_minutes,
        'sessions', break_sessions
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
  tz text := public.owner_calendar_timezone();
  sleep_avg numeric;
  sleep_nights integer;
  gym_days integer;
  habit_completed integer;
  habit_logged integer;
begin
  -- Average each calendar day's complete sleep after midnight splitting.
  select
    round(avg(day_minutes)),
    count(*)
  into sleep_avg, sleep_nights
  from (
    select
      day_cursor::date as sleep_day,
      sum(
        floor(extract(epoch from (clipped.clipped_end - clipped.clipped_start)) / 60)::integer
      ) as day_minutes
    from generate_series(range_start, range_end, interval '1 day') as day_cursor
    join public.sleep_logs
      on sleep_logs.wake_at is not null
     and sleep_logs.wake_at > sleep_logs.bedtime_at
    cross join lateral public.clip_interval_to_local_date(
      sleep_logs.bedtime_at,
      sleep_logs.wake_at,
      day_cursor::date,
      tz
    ) as clipped
    where clipped.clipped_end > clipped.clipped_start
      and floor(extract(epoch from (clipped.clipped_end - clipped.clipped_start)) / 60)::integer >= 1
    group by day_cursor::date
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
    'timezone', tz,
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
