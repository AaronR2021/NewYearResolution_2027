-- Storage buckets and object policies.
-- gym-progress is public. Anyone can view uploaded progress photos.
-- Report writes stay with privileged server paths. Staging PDFs stay private.
-- Public report objects are readable only while they are the currently published version.

insert into storage.buckets (id, name, public)
values
  ('gym-progress', 'gym-progress', true),
  ('monthly-reports-staging', 'monthly-reports-staging', false),
  ('monthly-reports-public', 'monthly-reports-public', true)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public;

create policy gym_progress_public_select
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'gym-progress');

create policy gym_progress_owner_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'gym-progress'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy gym_progress_owner_update
on storage.objects
for update
to authenticated
using (
  bucket_id = 'gym-progress'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'gym-progress'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy gym_progress_owner_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'gym-progress'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy monthly_reports_staging_owner_select
on storage.objects
for select
to authenticated
using (
  bucket_id = 'monthly-reports-staging'
  and public.is_owner()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy monthly_reports_public_select_published
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'monthly-reports-public'
  and exists (
    select 1
    from public.monthly_report_versions as versions
    join public.monthly_reports as reports
      on reports.id = versions.report_id
    where reports.status = 'published'
      and reports.published_version_id = versions.id
      and versions.public_storage_path = storage.objects.name
  )
);
