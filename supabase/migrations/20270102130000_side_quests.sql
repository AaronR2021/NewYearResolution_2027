-- Owner-only side quests for the mobile dashboard.
-- Public website roles have no read access.

create table public.side_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  due_date date,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint side_quests_title_length
    check (char_length(btrim(title)) between 1 and 200)
);

create index side_quests_user_id_completed_due_date_idx
  on public.side_quests (user_id, completed, due_date, created_at);

create trigger side_quests_set_updated_at
before update on public.side_quests
for each row
execute function public.set_updated_at();

alter table public.side_quests enable row level security;

revoke all on table public.side_quests from public, anon, authenticated;
grant select, insert, update, delete on table public.side_quests to authenticated;
grant select, insert, update, delete on table public.side_quests to service_role;

create policy side_quests_owner_all
on public.side_quests
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());
