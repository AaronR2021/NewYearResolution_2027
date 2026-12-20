-- Authoritative owner email allowlist. Left empty until authentication setup.
-- Do not insert an owner email in this migration.

create table public.owner_allowlist (
  email text primary key,
  created_at timestamptz not null default timezone('utc', now()),
  constraint owner_allowlist_email_normalized
    check (email = lower(btrim(email)) and email <> '')
);
