-- Supporting views and analytics RPCs.
-- Views and analytics functions run as the caller so RLS still applies.
-- profiles stays closed to visitors. owner_calendar_timezone() returns only the
-- single owner timezone required for public calendar calculations.

create or replace function public.owner_calendar_timezone()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select timezone from public.profiles order by created_at asc limit 1),
    'Asia/Kolkata'
  );
$$;

create or replace function public.union_interval_minutes(
  starts timestamptz[],
  ends timestamptz[]
)
returns integer
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  merged_minutes integer := 0;
begin
  if starts is null or ends is null or coalesce(array_length(starts, 1), 0) = 0 then
    return 0;
  end if;

  with raw as (
    select starts[i] as started_at, ends[i] as ended_at
    from generate_subscripts(starts, 1) as i
    where starts[i] is not null
      and ends[i] is not null
      and ends[i] > starts[i]
  ),
  ordered as (
    select
      started_at,
      ended_at,
      max(ended_at) over (
        order by started_at, ended_at
        rows between unbounded preceding and 1 preceding
      ) as prev_max_end
    from raw
  ),
  grouped as (
    select
      started_at,
      ended_at,
      sum(
        case
          when prev_max_end is null or started_at > prev_max_end then 1
          else 0
        end
      ) over (order by started_at, ended_at) as grp
    from ordered
  ),
  merged as (
    select min(started_at) as started_at, max(ended_at) as ended_at
    from grouped
    group by grp
  )
  select coalesce(
    sum(floor(extract(epoch from (ended_at - started_at)) / 60)::integer),
    0
  )
  into merged_minutes
  from merged;

  return merged_minutes;
end;
$$;

create or replace function public.clip_interval_to_local_date(
  started_at timestamptz,
  ended_at timestamptz,
  target_date date,
  tz text,
  out clipped_start timestamptz,
  out clipped_end timestamptz
)
language sql
immutable
set search_path = public, pg_temp
as $$
  select
    greatest(started_at, (target_date::timestamp at time zone tz)),
    least(ended_at, ((target_date + 1)::timestamp at time zone tz))
  where started_at is not null
    and ended_at is not null
    and ended_at > started_at
    and started_at < ((target_date + 1)::timestamp at time zone tz)
    and ended_at > (target_date::timestamp at time zone tz);
$$;

create view public.v_sleep_complete
with (security_invoker = true) as
select
  id,
  user_id,
  sleep_date,
  bedtime_at,
  wake_at,
  phone_off,
  floor(extract(epoch from (wake_at - bedtime_at)) / 60)::integer as duration_minutes
from public.sleep_logs
where bedtime_at is not null
  and wake_at is not null
  and wake_at > bedtime_at;

create view public.v_activity_effective_minutes
with (security_invoker = true) as
select
  id,
  user_id,
  workstream,
  activity_date,
  started_at,
  ended_at,
  duration_minutes,
  (started_at is not null and ended_at is not null) as is_timestamped,
  is_milestone
from public.activities;

create view public.v_milestone_activities
with (security_invoker = true) as
select
  id,
  user_id,
  workstream,
  title,
  activity_date,
  duration_minutes,
  started_at,
  ended_at
from public.activities
where is_milestone = true;

create view public.v_published_reports
with (security_invoker = true, security_barrier = true) as
select
  reports.report_month,
  versions.reviewed_title,
  versions.reviewed_description,
  versions.public_storage_path,
  reports.published_at
from public.monthly_reports as reports
join public.monthly_report_versions as versions
  on versions.id = reports.published_version_id
 and versions.report_id = reports.id
where reports.status = 'published'
  and versions.public_storage_path is not null
  and btrim(versions.public_storage_path) <> '';

create or replace function public.activity_minutes_for_range(
  range_start date,
  range_end date,
  workstream_filter text default null
)
returns integer
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  tz text := public.owner_calendar_timezone();
  timestamped_minutes integer := 0;
  duration_only_minutes integer := 0;
  day_cursor date;
  day_starts timestamptz[];
  day_ends timestamptz[];
begin
  if range_start is null or range_end is null or range_end < range_start then
    raise exception 'invalid analytics date range';
  end if;

  day_cursor := range_start;
  while day_cursor <= range_end loop
    select
      coalesce(array_agg(clipped.clipped_start), '{}'::timestamptz[]),
      coalesce(array_agg(clipped.clipped_end), '{}'::timestamptz[])
    into day_starts, day_ends
    from public.activities as activities
    cross join lateral public.clip_interval_to_local_date(
      activities.started_at,
      activities.ended_at,
      day_cursor,
      tz
    ) as clipped
    where activities.started_at is not null
      and activities.ended_at is not null
      and (workstream_filter is null or activities.workstream = workstream_filter)
      and clipped.clipped_end > clipped.clipped_start;

    timestamped_minutes := timestamped_minutes
      + public.union_interval_minutes(day_starts, day_ends);
    day_cursor := day_cursor + 1;
  end loop;

  select coalesce(sum(duration_minutes), 0)
  into duration_only_minutes
  from public.activities
  where (started_at is null or ended_at is null)
    and activity_date between range_start and range_end
    and (workstream_filter is null or workstream = workstream_filter);

  return timestamped_minutes + duration_only_minutes;
end;
$$;

create or replace function public.get_daily_summary(target_date date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  tz text := public.owner_calendar_timezone();
  sleep_row public.sleep_logs%rowtype;
  workout_row public.morning_workouts%rowtype;
  gym_row public.gym_attendance%rowtype;
  sleep_minutes integer;
begin
  if target_date is null then
    raise exception 'target_date is required';
  end if;

  select * into sleep_row
  from public.sleep_logs
  where sleep_date = target_date
  limit 1;

  select * into workout_row
  from public.morning_workouts
  where activity_date = target_date
  limit 1;

  select * into gym_row
  from public.gym_attendance
  where attendance_date = target_date
  limit 1;

  if sleep_row.id is not null
     and sleep_row.bedtime_at is not null
     and sleep_row.wake_at is not null then
    sleep_minutes := floor(extract(epoch from (sleep_row.wake_at - sleep_row.bedtime_at)) / 60)::integer;
  end if;

  return jsonb_build_object(
    'date', target_date,
    'timezone', tz,
    'sleep', case
      when sleep_row.id is null then jsonb_build_object('status', 'not_recorded')
      else jsonb_build_object(
        'status', 'recorded',
        'bedtime_at', sleep_row.bedtime_at,
        'wake_at', sleep_row.wake_at,
        'phone_off', sleep_row.phone_off,
        'duration_minutes', sleep_minutes,
        'complete', sleep_minutes is not null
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
    avg(duration_minutes),
    count(*)
  into sleep_avg, sleep_nights
  from public.v_sleep_complete
  where sleep_date between range_start and range_end;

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

create or replace function public.get_weekly_summary(week_start date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
begin
  if week_start is null or extract(isodow from week_start) <> 1 then
    raise exception 'week_start must be a Monday';
  end if;

  return public.period_summary(week_start, week_start + 6)
    || jsonb_build_object(
      'days', coalesce((
        select jsonb_agg(public.get_daily_summary(week_start + offset_days) order by offset_days)
        from generate_series(0, 6) as offset_days
      ), '[]'::jsonb)
    );
end;
$$;

create or replace function public.get_monthly_summary(year integer, month integer)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  range_start date;
  range_end date;
begin
  if year is null or month is null or month < 1 or month > 12 then
    raise exception 'year and month are required';
  end if;

  range_start := make_date(year, month, 1);
  range_end := (range_start + interval '1 month - 1 day')::date;

  return public.period_summary(range_start, range_end)
    || jsonb_build_object(
      'milestones', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', id,
            'workstream', workstream,
            'title', title,
            'activity_date', activity_date,
            'duration_minutes', duration_minutes
          )
          order by activity_date, title
        )
        from public.v_milestone_activities
        where activity_date between range_start and range_end
      ), '[]'::jsonb)
    );
end;
$$;

create or replace function public.get_yearly_summary(year integer)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  range_start date;
  range_end date;
begin
  if year is null then
    raise exception 'year is required';
  end if;

  range_start := make_date(year, 1, 1);
  range_end := make_date(year, 12, 31);

  return public.period_summary(range_start, range_end)
    || jsonb_build_object(
      'months', coalesce((
        select jsonb_agg(
          public.period_summary(
            make_date(year, month_number, 1),
            (make_date(year, month_number, 1) + interval '1 month - 1 day')::date
          )
          order by month_number
        )
        from generate_series(1, 12) as month_number
      ), '[]'::jsonb)
    );
end;
$$;

create or replace function public.get_progress_overview(period text)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  tz text := public.owner_calendar_timezone();
  today date := (timezone(tz, now()))::date;
  range_start date;
  range_end date := today;
begin
  if period = '7d' then
    range_start := today - 6;
  elsif period = '30d' then
    range_start := today - 29;
  elsif period = '90d' then
    range_start := today - 89;
  elsif period = 'year' then
    range_start := make_date(extract(year from today)::integer, 1, 1);
  else
    raise exception 'period must be 7d, 30d, 90d, or year';
  end if;

  return public.period_summary(range_start, range_end)
    || jsonb_build_object('period', period);
end;
$$;

create or replace function public.get_progress_photo_countdown()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  tz text := public.owner_calendar_timezone();
  latest_uploaded_at timestamptz;
  next_target timestamptz;
begin
  select max(uploaded_at)
  into latest_uploaded_at
  from public.progress_photos;

  if latest_uploaded_at is null then
    return jsonb_build_object(
      'status', 'not_recorded',
      'latest_uploaded_at', null,
      'next_target_at', null,
      'timezone', tz
    );
  end if;

  next_target := ((latest_uploaded_at at time zone tz) + interval '30 days') at time zone tz;

  return jsonb_build_object(
    'status', 'recorded',
    'latest_uploaded_at', latest_uploaded_at,
    'next_target_at', next_target,
    'timezone', tz
  );
end;
$$;

create or replace function public.check_activity_overlap(
  started_at timestamptz,
  ended_at timestamptz,
  exclude_id uuid default null
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
begin
  if not public.is_owner() then
    raise exception 'owner profile required';
  end if;

  if started_at is null or ended_at is null or ended_at <= started_at then
    raise exception 'started_at and ended_at are required and ended_at must be later';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', activities.id,
        'workstream', activities.workstream,
        'title', activities.title,
        'started_at', activities.started_at,
        'ended_at', activities.ended_at
      )
      order by activities.started_at
    )
    from public.activities
    where activities.user_id = (select auth.uid())
      and activities.started_at is not null
      and activities.ended_at is not null
      and activities.started_at < check_activity_overlap.ended_at
      and activities.ended_at > check_activity_overlap.started_at
      and (exclude_id is null or activities.id <> exclude_id)
  ), '[]'::jsonb);
end;
$$;

create or replace function public.list_journey_records(
  kind text,
  start_date date,
  end_date date,
  cursor text default null,
  result_limit integer default 100
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  page_limit integer;
  cursor_date date;
  cursor_id uuid;
begin
  if kind is null or start_date is null or end_date is null or end_date < start_date then
    raise exception 'kind, start_date, and end_date are required';
  end if;

  page_limit := least(greatest(coalesce(result_limit, 100), 1), 1000);

  if cursor is not null and btrim(cursor) <> '' then
    cursor_date := split_part(cursor, '|', 1)::date;
    cursor_id := split_part(cursor, '|', 2)::uuid;
  end if;

  if kind = 'activities' then
    return coalesce((
      select jsonb_agg(row_data order by sort_date, sort_id)
      from (
        select
          activities.activity_date as sort_date,
          activities.id as sort_id,
          to_jsonb(activities) as row_data
        from public.activities
        where activities.activity_date between start_date and end_date
          and (
            cursor_date is null
            or (activities.activity_date, activities.id) > (cursor_date, cursor_id)
          )
        order by activities.activity_date, activities.id
        limit page_limit
      ) as page
    ), '[]'::jsonb);
  elsif kind = 'sleep_logs' then
    return coalesce((
      select jsonb_agg(row_data order by sort_date, sort_id)
      from (
        select
          sleep_logs.sleep_date as sort_date,
          sleep_logs.id as sort_id,
          to_jsonb(sleep_logs) as row_data
        from public.sleep_logs
        where sleep_logs.sleep_date between start_date and end_date
          and (
            cursor_date is null
            or (sleep_logs.sleep_date, sleep_logs.id) > (cursor_date, cursor_id)
          )
        order by sleep_logs.sleep_date, sleep_logs.id
        limit page_limit
      ) as page
    ), '[]'::jsonb);
  elsif kind = 'morning_workouts' then
    return coalesce((
      select jsonb_agg(row_data order by sort_date, sort_id)
      from (
        select
          morning_workouts.activity_date as sort_date,
          morning_workouts.id as sort_id,
          to_jsonb(morning_workouts) as row_data
        from public.morning_workouts
        where morning_workouts.activity_date between start_date and end_date
          and (
            cursor_date is null
            or (morning_workouts.activity_date, morning_workouts.id) > (cursor_date, cursor_id)
          )
        order by morning_workouts.activity_date, morning_workouts.id
        limit page_limit
      ) as page
    ), '[]'::jsonb);
  elsif kind = 'habit_logs' then
    return coalesce((
      select jsonb_agg(row_data order by sort_date, sort_id)
      from (
        select
          habit_logs.activity_date as sort_date,
          habit_logs.id as sort_id,
          to_jsonb(habit_logs) as row_data
        from public.habit_logs
        where habit_logs.activity_date between start_date and end_date
          and (
            cursor_date is null
            or (habit_logs.activity_date, habit_logs.id) > (cursor_date, cursor_id)
          )
        order by habit_logs.activity_date, habit_logs.id
        limit page_limit
      ) as page
    ), '[]'::jsonb);
  elsif kind = 'gym_attendance' then
    return coalesce((
      select jsonb_agg(row_data order by sort_date, sort_id)
      from (
        select
          gym_attendance.attendance_date as sort_date,
          gym_attendance.id as sort_id,
          to_jsonb(gym_attendance) as row_data
        from public.gym_attendance
        where gym_attendance.attendance_date between start_date and end_date
          and (
            cursor_date is null
            or (gym_attendance.attendance_date, gym_attendance.id) > (cursor_date, cursor_id)
          )
        order by gym_attendance.attendance_date, gym_attendance.id
        limit page_limit
      ) as page
    ), '[]'::jsonb);
  elsif kind = 'progress_photos' then
    return coalesce((
      select jsonb_agg(row_data order by sort_date, sort_id)
      from (
        select
          (progress_photos.captured_at at time zone public.owner_calendar_timezone())::date as sort_date,
          progress_photos.id as sort_id,
          to_jsonb(progress_photos) as row_data
        from public.progress_photos
        where (progress_photos.captured_at at time zone public.owner_calendar_timezone())::date
          between start_date and end_date
          and (
            cursor_date is null
            or (
              (progress_photos.captured_at at time zone public.owner_calendar_timezone())::date,
              progress_photos.id
            ) > (cursor_date, cursor_id)
          )
        order by 1, progress_photos.id
        limit page_limit
      ) as page
    ), '[]'::jsonb);
  else
    raise exception 'unsupported journey record kind';
  end if;
end;
$$;

revoke all on function public.owner_calendar_timezone() from public, anon, authenticated;
revoke all on function public.union_interval_minutes(timestamptz[], timestamptz[]) from public, anon, authenticated;
revoke all on function public.clip_interval_to_local_date(timestamptz, timestamptz, date, text) from public, anon, authenticated;
revoke all on function public.activity_minutes_for_range(date, date, text) from public, anon, authenticated;
revoke all on function public.period_summary(date, date) from public, anon, authenticated;
revoke all on function public.get_daily_summary(date) from public, anon, authenticated;
revoke all on function public.get_weekly_summary(date) from public, anon, authenticated;
revoke all on function public.get_monthly_summary(integer, integer) from public, anon, authenticated;
revoke all on function public.get_yearly_summary(integer) from public, anon, authenticated;
revoke all on function public.get_progress_overview(text) from public, anon, authenticated;
revoke all on function public.get_progress_photo_countdown() from public, anon, authenticated;
revoke all on function public.check_activity_overlap(timestamptz, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.list_journey_records(text, date, date, text, integer) from public, anon, authenticated;

grant execute on function public.owner_calendar_timezone() to anon, authenticated;
grant execute on function public.union_interval_minutes(timestamptz[], timestamptz[]) to anon, authenticated;
grant execute on function public.clip_interval_to_local_date(timestamptz, timestamptz, date, text) to anon, authenticated;
grant execute on function public.activity_minutes_for_range(date, date, text) to anon, authenticated;
grant execute on function public.period_summary(date, date) to anon, authenticated;
grant execute on function public.get_daily_summary(date) to anon, authenticated;
grant execute on function public.get_weekly_summary(date) to anon, authenticated;
grant execute on function public.get_monthly_summary(integer, integer) to anon, authenticated;
grant execute on function public.get_yearly_summary(integer) to anon, authenticated;
grant execute on function public.get_progress_overview(text) to anon, authenticated;
grant execute on function public.get_progress_photo_countdown() to anon, authenticated;
grant execute on function public.list_journey_records(text, date, date, text, integer) to anon, authenticated;
grant execute on function public.check_activity_overlap(timestamptz, timestamptz, uuid) to authenticated;

revoke all on table public.v_sleep_complete from public, anon, authenticated;
revoke all on table public.v_activity_effective_minutes from public, anon, authenticated;
revoke all on table public.v_milestone_activities from public, anon, authenticated;
revoke all on table public.v_published_reports from public, anon, authenticated;

grant select on table public.v_sleep_complete to anon, authenticated;
grant select on table public.v_activity_effective_minutes to anon, authenticated;
grant select on table public.v_milestone_activities to anon, authenticated;
grant select on table public.v_published_reports to anon, authenticated;
