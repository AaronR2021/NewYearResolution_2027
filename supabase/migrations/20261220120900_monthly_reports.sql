-- Create the logical report first, then versions, then same-report version pointers.

create table public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  report_month date not null,
  status text not null,
  current_version_id uuid,
  published_version_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint monthly_reports_user_report_month_unique unique (user_id, report_month),
  constraint monthly_reports_id_user_id_unique unique (id, user_id),
  constraint monthly_reports_status_check
    check (status in ('awaiting_review', 'published', 'unpublished')),
  constraint monthly_reports_month_starts_on_first
    check (extract(day from report_month) = 1),
  constraint monthly_reports_published_fields
    check (
      status <> 'published'
      or (published_version_id is not null and published_at is not null)
    )
);

create index monthly_reports_user_id_report_month_idx
  on public.monthly_reports (user_id, report_month);

create index monthly_reports_published_idx
  on public.monthly_reports (user_id, report_month)
  where status = 'published';

create trigger monthly_reports_set_updated_at
before update on public.monthly_reports
for each row
execute function public.set_updated_at();

create table public.monthly_report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  version_number integer not null,
  staging_storage_path text not null,
  public_storage_path text,
  generated_title text not null,
  generated_description text not null,
  reviewed_title text not null,
  reviewed_description text not null,
  file_size_bytes bigint,
  uploaded_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint monthly_report_versions_report_same_owner
    foreign key (report_id, user_id)
    references public.monthly_reports (id, user_id)
    on delete restrict,
  constraint monthly_report_versions_id_report_id_unique unique (id, report_id),
  constraint monthly_report_versions_report_version_unique unique (report_id, version_number),
  constraint monthly_report_versions_version_number_positive
    check (version_number >= 1),
  constraint monthly_report_versions_staging_path_present
    check (btrim(staging_storage_path) <> ''),
  constraint monthly_report_versions_file_size_positive
    check (file_size_bytes is null or file_size_bytes > 0)
);

create index monthly_report_versions_report_id_version_number_idx
  on public.monthly_report_versions (report_id, version_number);

alter table public.monthly_reports
  add constraint monthly_reports_current_version_same_report
    foreign key (current_version_id, id)
    references public.monthly_report_versions (id, report_id);

alter table public.monthly_reports
  add constraint monthly_reports_published_version_same_report
    foreign key (published_version_id, id)
    references public.monthly_report_versions (id, report_id);
