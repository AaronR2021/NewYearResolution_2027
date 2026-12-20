create table public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  sleep_date date not null,
  bedtime_at timestamptz,
  phone_off boolean,
  wake_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint sleep_logs_user_sleep_date_unique unique (user_id, sleep_date),
  constraint sleep_logs_timestamp_order
    check (
      bedtime_at is null
      or wake_at is null
      or wake_at > bedtime_at
    )
);

create index sleep_logs_user_id_sleep_date_idx
  on public.sleep_logs (user_id, sleep_date);

create trigger sleep_logs_set_updated_at
before update on public.sleep_logs
for each row
execute function public.set_updated_at();

create table public.morning_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_date date not null,
  completed boolean not null,
  activity_description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint morning_workouts_user_activity_date_unique unique (user_id, activity_date)
);

create index morning_workouts_user_id_activity_date_idx
  on public.morning_workouts (user_id, activity_date);

create trigger morning_workouts_set_updated_at
before update on public.morning_workouts
for each row
execute function public.set_updated_at();
