-- Startup time sessions with start/end timestamps.
-- Multiple sessions may be recorded on the same date.
-- Ending the morning routine starts a session from the app.
-- Startup hours use completed session time when sessions exist, otherwise historical activity minutes.

create table public.startup_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_date date not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint startup_sessions_timestamp_order
    check (ended_at is null or ended_at > started_at)
);

create index startup_sessions_user_id_session_date_idx
  on public.startup_sessions (user_id, session_date);

create unique index startup_sessions_one_open_per_user
  on public.startup_sessions (user_id)
  where ended_at is null;

create trigger startup_sessions_set_updated_at
before update on public.startup_sessions
for each row
execute function public.set_updated_at();

alter table public.startup_sessions enable row level security;

revoke all on table public.startup_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.startup_sessions to authenticated;
grant select on table public.startup_sessions to anon;
grant select, insert, update, delete on table public.startup_sessions to service_role;

create policy startup_sessions_owner_all
on public.startup_sessions
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy startup_sessions_public_select
on public.startup_sessions
for select
to anon, authenticated
using (true);

create or replace function public.startup_minutes_for_range(
  range_start date,
  range_end date
)
returns integer
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  day_cursor date;
  session_minutes integer;
  total_minutes integer := 0;
begin
  if range_start is null or range_end is null or range_end < range_start then
    raise exception 'invalid analytics date range';
  end if;

  day_cursor := range_start;
  while day_cursor <= range_end loop
    select coalesce(sum(
      floor(extract(epoch from (ended_at - started_at)) / 60)::integer
    ), 0)
    into session_minutes
    from public.startup_sessions
    where session_date = day_cursor
      and ended_at is not null
      and ended_at > started_at;

    if exists (
      select 1
      from public.startup_sessions
      where session_date = day_cursor
        and ended_at is not null
        and ended_at > started_at
    ) then
      total_minutes := total_minutes + session_minutes;
    else
      total_minutes := total_minutes + public.activity_minutes_for_range(day_cursor, day_cursor, 'startup');
    end if;

    day_cursor := day_cursor + 1;
  end loop;

  return total_minutes;
end;
$$;

revoke all on function public.startup_minutes_for_range(date, date) from public, anon, authenticated;
grant execute on function public.startup_minutes_for_range(date, date) to anon, authenticated, service_role;

create or replace function public.get_daily_summary(target_date date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  tz text := public.owner_calendar_timezone();
  gym_row public.gym_attendance%rowtype;
  routine_row public.morning_routines%rowtype;
  sleep_minutes integer;
  sleep_complete boolean := false;
  sleep_bedtime timestamptz;
  sleep_wake timestamptz;
  sleep_phone_off boolean;
  sleep_sessions jsonb;
  break_minutes integer;
  break_sessions jsonb;
  startup_minutes integer;
  startup_sessions jsonb;
  workout_sessions jsonb;
  workout_completed boolean;
  workout_description text;
  career_minutes integer;
begin
  if target_date is null then
    raise exception 'target_date is required';
  end if;

  with day_sessions as (
    select
      sleep_logs.id,
      sleep_logs.bedtime_at,
      sleep_logs.wake_at,
      sleep_logs.phone_off,
      case
        when sleep_logs.wake_at is not null and sleep_logs.wake_at > sleep_logs.bedtime_at
          then floor(extract(epoch from (sleep_logs.wake_at - sleep_logs.bedtime_at)) / 60)::integer
        else null
      end as duration_minutes,
      sleep_logs.wake_at is not null and sleep_logs.wake_at > sleep_logs.bedtime_at as complete,
      sleep_logs.created_at
    from public.sleep_logs
    where (
        sleep_logs.wake_at is not null
        and sleep_logs.wake_at > sleep_logs.bedtime_at
        and (timezone(tz, sleep_logs.wake_at))::date = target_date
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
        'duration_minutes', case
          when ended_at is not null and ended_at > started_at
            then floor(extract(epoch from (ended_at - started_at)) / 60)::integer
          else null
        end,
        'complete', ended_at is not null and ended_at > started_at
      )
      order by started_at, created_at
    ), '[]'::jsonb)
  into startup_minutes, startup_sessions
  from public.startup_sessions
  where session_date = target_date;

  if startup_sessions = '[]'::jsonb then
    startup_minutes := null;
  end if;

  select
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', morning_workouts.id,
        'completed', morning_workouts.completed,
        'activity_description', morning_workouts.activity_description
      )
      order by morning_workouts.created_at, morning_workouts.id
    ), '[]'::jsonb),
    bool_or(morning_workouts.completed),
    string_agg(nullif(btrim(morning_workouts.activity_description), ''), ' · ' order by morning_workouts.created_at, morning_workouts.id)
  into workout_sessions, workout_completed, workout_description
  from public.morning_workouts
  where activity_date = target_date;

  select * into routine_row
  from public.morning_routines
  where routine_date = target_date
  limit 1;

  select * into gym_row
  from public.gym_attendance
  where attendance_date = target_date
  limit 1;

  career_minutes := public.activity_minutes_for_range(target_date, target_date, 'career');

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
    'morning_routine', case
      when routine_row.id is null then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', case when routine_row.ended_at is null then 'in_progress' else 'recorded' end,
        'started_at', routine_row.started_at,
        'ended_at', routine_row.ended_at,
        'duration_minutes', case
          when routine_row.ended_at is not null and routine_row.ended_at > routine_row.started_at
            then floor(extract(epoch from (routine_row.ended_at - routine_row.started_at)) / 60)::integer
          else null
        end,
        'tasks_done', routine_row.tasks_done,
        'tasks_total', routine_row.tasks_total
      )
    end,
    'morning_workout', case
      when workout_sessions = '[]'::jsonb then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', case when workout_completed then 'completed' else 'not_completed' end,
        'activity_description', workout_description,
        'sessions', workout_sessions
      )
    end,
    'startup_time', case
      when startup_sessions = '[]'::jsonb then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', 'recorded',
        'duration_minutes', startup_minutes,
        'sessions', startup_sessions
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
    'career_minutes', career_minutes,
    'startup_minutes', public.startup_minutes_for_range(target_date, target_date),
    'combined_minutes', career_minutes + public.startup_minutes_for_range(target_date, target_date),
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
  career_minutes integer;
  startup_minutes integer;
begin
  select
    round(avg(day_minutes)),
    count(*)
  into sleep_avg, sleep_nights
  from (
    select
      (timezone(tz, wake_at))::date as wake_day,
      sum(floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer) as day_minutes
    from public.sleep_logs
    where wake_at is not null
      and wake_at > bedtime_at
      and (timezone(tz, wake_at))::date between range_start and range_end
    group by (timezone(tz, wake_at))::date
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

  career_minutes := public.activity_minutes_for_range(range_start, range_end, 'career');
  startup_minutes := public.startup_minutes_for_range(range_start, range_end);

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
    'career_minutes', career_minutes,
    'startup_minutes', startup_minutes,
    'combined_minutes', career_minutes + startup_minutes
  );
end;
$$;
