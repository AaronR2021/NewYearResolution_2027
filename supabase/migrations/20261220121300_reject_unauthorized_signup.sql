-- Before User Created hook. Rejects signup unless the email is on owner_allowlist.
-- Does not insert profiles. Empty allowlist keeps owner access closed.

create or replace function public.reject_unauthorized_signup(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  normalized_email text;
begin
  normalized_email := lower(btrim(coalesce(event -> 'user' ->> 'email', '')));

  if normalized_email = ''
     or not exists (
       select 1
       from public.owner_allowlist
       where email = normalized_email
     ) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Owner signup is closed until the allowlisted Google email is configured.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

revoke all on function public.reject_unauthorized_signup(jsonb) from public, anon, authenticated;
grant execute on function public.reject_unauthorized_signup(jsonb) to supabase_auth_admin;

grant usage on schema public to supabase_auth_admin;
grant select on table public.owner_allowlist to supabase_auth_admin;
