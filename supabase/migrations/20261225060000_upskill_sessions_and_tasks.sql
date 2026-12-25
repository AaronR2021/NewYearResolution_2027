-- Upskill may be started and ended more than once on the same date.
-- Daily tasks can be checked independently of a session.
-- Public daily summaries expose total time spent and completed/total tasks.

alter table public.upskill_sessions
  drop constraint if exists upskill_sessions_user_session_date_unique;

create table public.upskill_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  task_date date not null,
  tasks_done integer not null default 0,
  tasks_total integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint upskill_days_user_task_date_unique unique (user_id, task_date),
  constraint upskill_days_task_counts
    check (tasks_done >= 0 and tasks_total >= 0 and tasks_done <= tasks_total)
);

create index upskill_days_user_id_task_date_idx
  on public.upskill_days (user_id, task_date);

create trigger upskill_days_set_updated_at
before update on public.upskill_days
for each row
execute function public.set_updated_at();

create table public.upskill_tasks (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.upskill_days (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  sort_order integer not null,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint upskill_tasks_title_length
    check (char_length(btrim(title)) between 1 and 120),
  constraint upskill_tasks_day_sort_unique unique (day_id, sort_order)
);

create index upskill_tasks_day_id_idx
  on public.upskill_tasks (day_id, sort_order);

create trigger upskill_tasks_set_updated_at
before update on public.upskill_tasks
for each row
execute function public.set_updated_at();

create or replace function public.refresh_upskill_day_counts()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_day_id uuid;
begin
  target_day_id := coalesce(new.day_id, old.day_id);

  update public.upskill_days
  set
    tasks_total = (
      select count(*)
      from public.upskill_tasks
      where day_id = target_day_id
    ),
    tasks_done = (
      select count(*)
      from public.upskill_tasks
      where day_id = target_day_id
        and completed = true
    )
  where id = target_day_id;

  return coalesce(new, old);
end;
$$;

create trigger upskill_tasks_refresh_counts
after insert or update or delete on public.upskill_tasks
for each row
execute function public.refresh_upskill_day_counts();

revoke all on function public.refresh_upskill_day_counts() from public, anon, authenticated;

alter table public.upskill_days enable row level security;
alter table public.upskill_tasks enable row level security;

revoke all on table public.upskill_days from public, anon, authenticated;
revoke all on table public.upskill_tasks from public, anon, authenticated;
grant select, insert, update, delete on table public.upskill_days to authenticated;
grant select on table public.upskill_days to anon;
grant select, insert, update, delete on table public.upskill_days to service_role;
grant select, insert, update, delete on table public.upskill_tasks to authenticated;
grant select, insert, update, delete on table public.upskill_tasks to service_role;

create policy upskill_days_owner_all
on public.upskill_days
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy upskill_days_public_select
on public.upskill_days
for select
to anon, authenticated
using (true);

create policy upskill_tasks_owner_all
on public.upskill_tasks
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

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
  upskill_day public.upskill_days%rowtype;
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
  upskill_minutes integer;
  upskill_sessions jsonb;
  upskill_open boolean := false;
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
    ), '[]'::jsonb),
    coalesce(bool_or(ended_at is null), false)
  into upskill_minutes, upskill_sessions, upskill_open
  from public.upskill_sessions
  where session_date = target_date;

  if upskill_sessions = '[]'::jsonb then
    upskill_minutes := null;
  elsif not exists (
    select 1
    from public.upskill_sessions
    where session_date = target_date
      and ended_at is not null
      and ended_at > started_at
  ) then
    upskill_minutes := null;
  end if;

  select * into routine_row
  from public.morning_routines
  where routine_date = target_date
  limit 1;

  select * into upskill_day
  from public.upskill_days
  where task_date = target_date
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
      when workout_sessions = '[]'::jsonb then jsonb_build_object('status', 'missed')
      else jsonb_build_object(
        'status', 'completed',
        'activity_description', workout_description,
        'sessions', workout_sessions
      )
    end,
    'upskill', case
      when upskill_sessions = '[]'::jsonb
        and coalesce(upskill_day.tasks_done, 0) = 0
        then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', case when upskill_open then 'in_progress' else 'recorded' end,
        'duration_minutes', upskill_minutes,
        'tasks_done', coalesce(upskill_day.tasks_done, 0),
        'tasks_total', coalesce(upskill_day.tasks_total, 3)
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
