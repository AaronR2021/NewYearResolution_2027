-- Timeline can store uploaded images with an owner-written title.
-- Public pages still show title and thumbnail only.

alter table public.journey_videos
  drop constraint if exists journey_videos_source;

alter table public.journey_videos
  add constraint journey_videos_source
  check (source in ('youtube', 'substack', 'image'));

alter table public.journey_videos
  add column if not exists storage_path text;

alter table public.journey_videos
  drop constraint if exists journey_videos_storage_path_length;

alter table public.journey_videos
  add constraint journey_videos_storage_path_length
  check (
    storage_path is null
    or char_length(btrim(storage_path)) between 1 and 300
  );

insert into storage.buckets (id, name, public)
values ('timeline-images', 'timeline-images', true)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public;

drop policy if exists timeline_images_public_select on storage.objects;
create policy timeline_images_public_select
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'timeline-images');

drop policy if exists timeline_images_owner_insert on storage.objects;
create policy timeline_images_owner_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'timeline-images'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists timeline_images_owner_update on storage.objects;
create policy timeline_images_owner_update
on storage.objects
for update
to authenticated
using (
  bucket_id = 'timeline-images'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'timeline-images'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists timeline_images_owner_delete on storage.objects;
create policy timeline_images_owner_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'timeline-images'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
