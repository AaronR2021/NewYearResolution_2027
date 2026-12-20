-- Habit rows are seeded only after the owner profile exists.
-- This migration creates the tables and does not insert seed data.

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint habits_id_user_id_unique unique (id, user_id),
  constraint habits_name_present
    check (btrim(name) <> '')
);

create trigger habits_set_updated_at
before update on public.habits
for each row
execute function public.set_updated_at();

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  habit_id uuid not null,
  activity_date date not null,
  status text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint habit_logs_habit_same_owner
    foreign key (habit_id, user_id)
    references public.habits (id, user_id)
    on delete restrict,
  constraint habit_logs_habit_activity_date_unique unique (habit_id, activity_date),
  constraint habit_logs_status_check
    check (status in ('completed', 'not_completed'))
);

create index habit_logs_user_id_activity_date_idx
  on public.habit_logs (user_id, activity_date);

create trigger habit_logs_set_updated_at
before update on public.habit_logs
for each row
execute function public.set_updated_at();
