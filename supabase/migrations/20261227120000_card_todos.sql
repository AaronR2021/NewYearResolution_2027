-- Owner-only daily todos for each dashboard card.
-- Public website roles have no read access.

create table public.card_todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  card_id text not null,
  todo_date date not null,
  title text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint card_todos_card_id
    check (card_id in (
      'mass',
      'sleep',
      'routine',
      'startup',
      'workout',
      'upskill',
      'career',
      'journey',
      'break',
      'gym',
      'mental'
    )),
  constraint card_todos_title_length
    check (char_length(btrim(title)) between 1 and 200)
);

create index card_todos_user_id_todo_date_card_id_idx
  on public.card_todos (user_id, todo_date, card_id, created_at);

create trigger card_todos_set_updated_at
before update on public.card_todos
for each row
execute function public.set_updated_at();

alter table public.card_todos enable row level security;

revoke all on table public.card_todos from public, anon, authenticated;
grant select, insert, update, delete on table public.card_todos to authenticated;
grant select, insert, update, delete on table public.card_todos to service_role;

create policy card_todos_owner_all
on public.card_todos
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());
