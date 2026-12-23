-- Break tracking, wake-up only after bedtime, and daily sleep totals for averages.

delete from public.sleep_logs
where bedtime_at is null;

alter table public.sleep_logs
  alter column bedtime_at set not null;

alter table public.sleep_logs
  drop constraint if exists sleep_logs_timestamp_order;

alter table public.sleep_logs
  add constraint sleep_logs_timestamp_order
  check (wake_at is null or wake_at > bedtime_at);

create unique index if not exists sleep_logs_one_open_per_user
  on public.sleep_logs (user_id)
  where wake_at is null;

create table public.breaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  break_date date not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint breaks_timestamp_order
    check (ended_at is null or ended_at > started_at),
  constraint breaks_reason_length
    check (reason is null or char_length(btrim(reason)) between 1 and 200)
);

create index breaks_user_id_break_date_idx
  on public.breaks (user_id, break_date);

create unique index breaks_one_open_per_user
  on public.breaks (user_id)
  where ended_at is null;

create trigger breaks_set_updated_at
before update on public.breaks
for each row
execute function public.set_updated_at();

alter table public.breaks enable row level security;

revoke all on table public.breaks from public, anon, authenticated;
grant select, insert, update, delete on table public.breaks to authenticated;
grant select on table public.breaks to anon;
grant select, insert, update, delete on table public.breaks to service_role;

create policy breaks_owner_all
on public.breaks
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy breaks_public_select
on public.breaks
for select
to anon, authenticated
using (true);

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

  select
    coalesce(sum(
      case
        when wake_at is not null and wake_at > bedtime_at
          then floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer
        else 0
      end
    ), 0),
    bool_or(wake_at is not null and wake_at > bedtime_at),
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
          when wake_at is not null and wake_at > bedtime_at
            then floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer
          else null
        end,
        'complete', wake_at is not null and wake_at > bedtime_at
      )
      order by bedtime_at, created_at
    ), '[]'::jsonb)
  into sleep_minutes, sleep_complete, sleep_bedtime, sleep_wake, sleep_phone_off, sleep_sessions
  from public.sleep_logs
  where sleep_date = target_date;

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
  sleep_avg numeric;
  sleep_nights integer;
  gym_days integer;
  habit_completed integer;
  habit_logged integer;
begin
  -- Average the complete sleep total for each recorded date.
  -- Multiple sessions on the same date count as one day, not separate nights.
  select
    round(avg(day_minutes)),
    count(*)
  into sleep_avg, sleep_nights
  from (
    select
      sleep_date,
      sum(floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer) as day_minutes
    from public.sleep_logs
    where sleep_date between range_start and range_end
      and bedtime_at is not null
      and wake_at is not null
      and wake_at > bedtime_at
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
