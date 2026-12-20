-- Row Level Security and client grants.
-- owner_allowlist stays closed to anon and authenticated.
-- profiles policies use auth.uid() = id only, so child-table owner checks cannot recurse.

create or replace function public.is_owner()
returns boolean
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
  );
$$;

revoke all on function public.is_owner() from public, anon, authenticated;
grant execute on function public.is_owner() to authenticated;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.is_valid_iana_timezone(text) from public, anon, authenticated;
revoke all on function public.is_valid_social_links(jsonb) from public, anon, authenticated;
revoke all on function public.null_activity_preset_before_delete() from public, anon, authenticated;
revoke all on function public.protect_progress_photo_immutable_columns() from public, anon, authenticated;

grant execute on function public.set_updated_at() to authenticated;
grant execute on function public.is_valid_iana_timezone(text) to authenticated;
grant execute on function public.is_valid_social_links(jsonb) to authenticated;
grant execute on function public.null_activity_preset_before_delete() to authenticated;
grant execute on function public.protect_progress_photo_immutable_columns() to authenticated;

revoke all on table public.owner_allowlist from public, anon, authenticated;
revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.public_profile from public, anon, authenticated;
revoke all on table public.activity_presets from public, anon, authenticated;
revoke all on table public.activities from public, anon, authenticated;
revoke all on table public.sleep_logs from public, anon, authenticated;
revoke all on table public.morning_workouts from public, anon, authenticated;
revoke all on table public.habits from public, anon, authenticated;
revoke all on table public.habit_logs from public, anon, authenticated;
revoke all on table public.gym_attendance from public, anon, authenticated;
revoke all on table public.progress_photos from public, anon, authenticated;
revoke all on table public.monthly_reports from public, anon, authenticated;
revoke all on table public.monthly_report_versions from public, anon, authenticated;

grant select, update on table public.profiles to authenticated;

grant select, insert, update on table public.public_profile to authenticated;
grant select on table public.public_profile to anon;

grant select, insert, update, delete on table public.activity_presets to authenticated;

grant select, insert, update, delete on table public.activities to authenticated;
grant select on table public.activities to anon;

grant select, insert, update, delete on table public.sleep_logs to authenticated;
grant select on table public.sleep_logs to anon;

grant select, insert, update, delete on table public.morning_workouts to authenticated;
grant select on table public.morning_workouts to anon;

grant select, insert, update, delete on table public.habits to authenticated;
grant select on table public.habits to anon;

grant select, insert, update, delete on table public.habit_logs to authenticated;
grant select on table public.habit_logs to anon;

grant select, insert, update, delete on table public.gym_attendance to authenticated;
grant select on table public.gym_attendance to anon;

grant select, update on table public.progress_photos to authenticated;
grant select on table public.progress_photos to anon;

grant select on table public.monthly_reports to authenticated, anon;

grant select on table public.monthly_report_versions to authenticated;
grant select (
  id,
  report_id,
  reviewed_title,
  reviewed_description,
  public_storage_path
) on table public.monthly_report_versions to anon;

alter table public.owner_allowlist enable row level security;
alter table public.profiles enable row level security;
alter table public.public_profile enable row level security;
alter table public.activity_presets enable row level security;
alter table public.activities enable row level security;
alter table public.sleep_logs enable row level security;
alter table public.morning_workouts enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.gym_attendance enable row level security;
alter table public.progress_photos enable row level security;
alter table public.monthly_reports enable row level security;
alter table public.monthly_report_versions enable row level security;

create policy profiles_select_own
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

create policy profiles_update_own
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy public_profile_select_own
on public.public_profile
for select
to authenticated
using (user_id = (select auth.uid()) and public.is_owner());

create policy public_profile_insert_own
on public.public_profile
for insert
to authenticated
with check (user_id = (select auth.uid()) and public.is_owner());

create policy public_profile_update_own
on public.public_profile
for update
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy public_profile_select_published
on public.public_profile
for select
to anon, authenticated
using (is_published = true);

create policy activity_presets_owner_all
on public.activity_presets
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy activities_owner_all
on public.activities
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy activities_public_select
on public.activities
for select
to anon, authenticated
using (true);

create policy sleep_logs_owner_all
on public.sleep_logs
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy sleep_logs_public_select
on public.sleep_logs
for select
to anon, authenticated
using (true);

create policy morning_workouts_owner_all
on public.morning_workouts
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy morning_workouts_public_select
on public.morning_workouts
for select
to anon, authenticated
using (true);

create policy habits_owner_all
on public.habits
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy habits_public_select
on public.habits
for select
to anon, authenticated
using (true);

create policy habit_logs_owner_all
on public.habit_logs
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy habit_logs_public_select
on public.habit_logs
for select
to anon, authenticated
using (true);

create policy gym_attendance_owner_all
on public.gym_attendance
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy gym_attendance_public_select
on public.gym_attendance
for select
to anon, authenticated
using (true);

create policy progress_photos_owner_select
on public.progress_photos
for select
to authenticated
using (user_id = (select auth.uid()) and public.is_owner());

create policy progress_photos_owner_update
on public.progress_photos
for update
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy progress_photos_public_select
on public.progress_photos
for select
to anon, authenticated
using (true);

create policy monthly_reports_owner_select
on public.monthly_reports
for select
to authenticated
using (user_id = (select auth.uid()) and public.is_owner());

create policy monthly_reports_public_select
on public.monthly_reports
for select
to anon, authenticated
using (status = 'published');

create policy monthly_report_versions_owner_select
on public.monthly_report_versions
for select
to authenticated
using (user_id = (select auth.uid()) and public.is_owner());

create policy monthly_report_versions_public_select
on public.monthly_report_versions
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.monthly_reports as reports
    where reports.id = monthly_report_versions.report_id
      and reports.status = 'published'
      and reports.published_version_id = monthly_report_versions.id
  )
);
