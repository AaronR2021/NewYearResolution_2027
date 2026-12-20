create table public.gym_attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  attendance_date date not null,
  attended boolean not null,
  duration_minutes integer,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint gym_attendance_user_attendance_date_unique unique (user_id, attendance_date),
  constraint gym_attendance_duration_positive
    check (duration_minutes is null or duration_minutes > 0)
);

create index gym_attendance_user_id_attendance_date_idx
  on public.gym_attendance (user_id, attendance_date);

create trigger gym_attendance_set_updated_at
before update on public.gym_attendance
for each row
execute function public.set_updated_at();

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  captured_at timestamptz not null,
  uploaded_at timestamptz not null,
  weight_kg numeric,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint progress_photos_storage_path_unique unique (storage_path),
  constraint progress_photos_storage_path_present
    check (btrim(storage_path) <> ''),
  constraint progress_photos_weight_positive
    check (weight_kg is null or weight_kg > 0)
);

create index progress_photos_user_id_captured_at_idx
  on public.progress_photos (user_id, captured_at desc);

create index progress_photos_user_id_uploaded_at_idx
  on public.progress_photos (user_id, uploaded_at desc);

create or replace function public.protect_progress_photo_immutable_columns()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id
    or new.storage_path is distinct from old.storage_path
    or new.uploaded_at is distinct from old.uploaded_at then
    raise exception 'progress_photos.user_id, storage_path, and uploaded_at are immutable';
  end if;

  return new;
end;
$$;

create trigger progress_photos_protect_immutable_columns
before update on public.progress_photos
for each row
execute function public.protect_progress_photo_immutable_columns();
