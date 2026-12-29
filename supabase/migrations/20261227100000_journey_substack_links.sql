-- Timeline links may be YouTube videos or Substack posts.
-- Existing rows remain YouTube. Public pages still show title and thumbnail only.

alter table public.journey_videos
  add column if not exists source text not null default 'youtube';

alter table public.journey_videos
  drop constraint if exists journey_videos_source;

alter table public.journey_videos
  add constraint journey_videos_source
  check (source in ('youtube', 'substack'));

alter table public.journey_videos
  drop constraint if exists journey_videos_video_id_length;

alter table public.journey_videos
  add constraint journey_videos_video_id_length
  check (char_length(btrim(video_id)) between 1 and 200);
