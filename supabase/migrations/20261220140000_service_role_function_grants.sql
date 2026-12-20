-- Automatic table grants were disabled on the hosted project.
-- Edge Functions use the service role after JWT and allowlist checks, so that
-- role needs explicit table and RPC privileges. Client grants stay unchanged.

grant select on table public.owner_allowlist to service_role;

grant select, insert, update on table public.profiles to service_role;
grant select, insert, update, delete on table public.public_profile to service_role;
grant select, insert, update, delete on table public.activity_presets to service_role;
grant select, insert, update, delete on table public.activities to service_role;
grant select, insert, update, delete on table public.sleep_logs to service_role;
grant select, insert, update, delete on table public.morning_workouts to service_role;
grant select, insert, update, delete on table public.habits to service_role;
grant select, insert, update, delete on table public.habit_logs to service_role;
grant select, insert, update, delete on table public.gym_attendance to service_role;
grant select, insert, update, delete on table public.progress_photos to service_role;
grant select, insert, update, delete on table public.monthly_reports to service_role;
grant select, insert, update, delete on table public.monthly_report_versions to service_role;

grant select on table public.v_sleep_complete to service_role;
grant select on table public.v_activity_effective_minutes to service_role;
grant select on table public.v_milestone_activities to service_role;
grant select on table public.v_published_reports to service_role;

grant execute on function public.owner_calendar_timezone() to service_role;
grant execute on function public.union_interval_minutes(timestamptz[], timestamptz[]) to service_role;
grant execute on function public.clip_interval_to_local_date(timestamptz, timestamptz, date, text) to service_role;
grant execute on function public.activity_minutes_for_range(date, date, text) to service_role;
grant execute on function public.period_summary(date, date) to service_role;
grant execute on function public.get_daily_summary(date) to service_role;
grant execute on function public.get_weekly_summary(date) to service_role;
grant execute on function public.get_monthly_summary(integer, integer) to service_role;
grant execute on function public.get_yearly_summary(integer) to service_role;
grant execute on function public.get_progress_overview(text) to service_role;
grant execute on function public.get_progress_photo_countdown() to service_role;
grant execute on function public.list_journey_records(text, date, date, text, integer) to service_role;
grant execute on function public.check_activity_overlap(timestamptz, timestamptz, uuid) to service_role;
