create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  email text not null,
  avatar_url text,
  timezone text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_email_unique unique (email),
  constraint profiles_email_normalized
    check (email = lower(btrim(email)) and email <> ''),
  constraint profiles_timezone_iana
    check (public.is_valid_iana_timezone(timezone))
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();
