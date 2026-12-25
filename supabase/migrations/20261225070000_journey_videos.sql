-- Journey YouTube links. created_at is used only for chronological order.
-- Public pages show title and thumbnail, not the saved date or time.

create table public.journey_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  youtube_url text not null,
  video_id text not null,
  title text not null,
  thumbnail_url text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint journey_videos_url_length
    check (char_length(btrim(youtube_url)) between 1 and 500),
  constraint journey_videos_video_id_length
    check (char_length(btrim(video_id)) between 6 and 20),
  constraint journey_videos_title_length
    check (char_length(btrim(title)) between 1 and 300)
);

create index journey_videos_user_id_created_at_idx
  on public.journey_videos (user_id, created_at desc);

create trigger journey_videos_set_updated_at
before update on public.journey_videos
for each row
execute function public.set_updated_at();

alter table public.journey_videos enable row level security;

revoke all on table public.journey_videos from public, anon, authenticated;
grant select, insert, update, delete on table public.journey_videos to authenticated;
grant select on table public.journey_videos to anon;
grant select, insert, update, delete on table public.journey_videos to service_role;

create policy journey_videos_owner_all
on public.journey_videos
for all
to authenticated
using (user_id = (select auth.uid()) and public.is_owner())
with check (user_id = (select auth.uid()) and public.is_owner());

create policy journey_videos_public_select
on public.journey_videos
for select
to anon, authenticated
using (true);
