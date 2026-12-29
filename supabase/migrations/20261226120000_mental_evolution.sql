-- Owner-only daily Mental Evolution checklist.
-- Progress is stored for the owner app and is not exposed to the public website.

create table public.mental_evolution_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  task_date date not null,
  tasks_done integer not null default 0,
  tasks_total integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint mental_evolution_days_user_task_date_unique unique (user_id, task_date),
  constraint mental_evolution_days_task_counts
    check (tasks_done >= 0 and tasks_total >= 0 and tasks_done <= tasks_total)
);

create index mental_evolution_days_user_id_task_date_idx
  on public.mental_evolution_days (user_id, task_date);

create trigger mental_evolution_days_set_updated_at
before update on public.mental_evolution_days
for each row
execute function public.set_updated_at();

create table public.mental_evolution_tasks (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.mental_evolution_days (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  sort_order integer not null,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint mental_evolution_tasks_title_length
    check (char_length(btrim(title)) between 1 and 120),
  constraint mental_evolution_tasks_day_sort_unique unique (day_id, sort_order)
);

create index mental_evolution_tasks_day_id_idx
  on public.mental_evolution_tasks (day_id, sort_order);

create trigger mental_evolution_tasks_set_updated_at
before update on public.mental_evolution_tasks
for each row
execute function public.set_updated_at();

create or replace function public.refresh_mental_evolution_day_counts()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_day_id uuid;
begin
  target_day_id := coalesce(new.day_id, old.day_id);

  update public.mental_evolution_days
  set
    tasks_total = (
      select count(*)
      from public.mental_evolution_tasks
      where day_id = target_day_id
    ),
    tasks_done = (
      select count(*)
      from public.mental_evolution_tasks
      where day_id = target_day_id
        and completed = true
    )
  where id = target_day_id;

  return coalesce(new, old);
end;
$$;

create trigger mental_evolution_tasks_refresh_counts
after insert or update or delete on public.mental_evolution_tasks
for each row
execute function public.refresh_mental_evolution_day_counts();

revoke all on function public.refresh_mental_evolution_day_counts() from public, anon, authenticated;

alter table public.mental_evolution_days enable row level security;
alter table public.mental_evolution_tasks enable row level security;

revoke all on table public.mental_evolution_days from public, anon, authenticated;
revoke all on table public.mental_evolution_tasks from public, anon, authenticated;
grant select, insert, update, delete on table public.mental_evolution_days to authenticated;
grant select, insert, update, delete on table public.mental_evolution_days to service_role;
grant select, insert, update, delete on table public.mental_evolution_tasks to authenticated;
grant select, insert, update, delete on table public.mental_evolution_tasks to service_role;

create policy mental_evolution_days_owner_all
on public.mental_evolution_days
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy mental_evolution_tasks_owner_all
on public.mental_evolution_tasks
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());
