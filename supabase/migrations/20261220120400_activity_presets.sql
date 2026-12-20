create table public.activity_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workstream text not null,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint activity_presets_id_user_id_unique unique (id, user_id),
  constraint activity_presets_workstream_check
    check (workstream in ('career', 'startup')),
  constraint activity_presets_name_present
    check (btrim(name) <> '')
);

create index activity_presets_user_id_idx
  on public.activity_presets (user_id);

create trigger activity_presets_set_updated_at
before update on public.activity_presets
for each row
execute function public.set_updated_at();
