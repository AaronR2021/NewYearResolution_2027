-- Progress photos may be uploaded only after 30 owner-timezone days have passed
-- since the last successful upload. The first photo is always allowed.

create or replace function public.enforce_progress_photo_upload_interval()
returns trigger
language plpgsql
as $$
declare
  tz text;
  latest_uploaded_at timestamptz;
  next_target timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select timezone
  into tz
  from public.profiles
  where id = new.user_id;

  tz := coalesce(tz, 'Asia/Kolkata');

  select max(uploaded_at)
  into latest_uploaded_at
  from public.progress_photos
  where user_id = new.user_id;

  if latest_uploaded_at is not null then
    next_target := ((latest_uploaded_at at time zone tz) + interval '30 days') at time zone tz;

    if now() < next_target then
      raise exception 'Progress photos can be uploaded only after 30 days have passed since the last upload.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists progress_photos_enforce_upload_interval on public.progress_photos;

create trigger progress_photos_enforce_upload_interval
before insert on public.progress_photos
for each row
execute function public.enforce_progress_photo_upload_interval();
