create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  preset_id uuid,
  workstream text not null,
  preset_name_snapshot text,
  title text not null,
  description text,
  notes text,
  activity_date date not null,
  duration_minutes integer not null,
  started_at timestamptz,
  ended_at timestamptz,
  overlap_confirmed boolean not null default false,
  is_milestone boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint activities_workstream_check
    check (workstream in ('career', 'startup')),
  constraint activities_title_present
    check (btrim(title) <> ''),
  constraint activities_preset_same_owner
    foreign key (preset_id, user_id)
    references public.activity_presets (id, user_id)
    match simple,
  constraint activities_duration_rules
    check (
      (
        started_at is not null
        and ended_at is not null
        and ended_at > started_at
        and duration_minutes = floor(extract(epoch from (ended_at - started_at)) / 60)::integer
        and duration_minutes >= 1
      )
      or (
        (started_at is null or ended_at is null)
        and duration_minutes > 0
      )
    )
);

create index activities_user_id_activity_date_idx
  on public.activities (user_id, activity_date);

create trigger activities_set_updated_at
before update on public.activities
for each row
execute function public.set_updated_at();

create or replace function public.null_activity_preset_before_delete()
returns trigger
language plpgsql
as $$
begin
  update public.activities
  set preset_id = null
  where preset_id = old.id
    and user_id = old.user_id;

  return old;
end;
$$;

create trigger activity_presets_null_activities_before_delete
before delete on public.activity_presets
for each row
execute function public.null_activity_preset_before_delete();
