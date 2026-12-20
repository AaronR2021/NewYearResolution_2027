-- Profile and public-profile checks call these functions as the inserting role.
-- Trigger functions also run as the role that writes the row.

grant execute on function public.is_valid_iana_timezone(text) to service_role;
grant execute on function public.is_valid_social_links(jsonb) to service_role;
grant execute on function public.set_updated_at() to service_role;
grant execute on function public.null_activity_preset_before_delete() to service_role;
grant execute on function public.protect_progress_photo_immutable_columns() to service_role;
grant execute on function public.is_owner() to service_role;
