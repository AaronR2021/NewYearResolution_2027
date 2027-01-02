-- Timeline can store owner-written notes.
-- Public pages show the note text. Long notes can be expanded on the website.

alter table public.journey_videos
  drop constraint if exists journey_videos_source;

alter table public.journey_videos
  add constraint journey_videos_source
  check (source in ('youtube', 'substack', 'image', 'note'));

alter table public.journey_videos
  add column if not exists body text;

alter table public.journey_videos
  drop constraint if exists journey_videos_body_length;

alter table public.journey_videos
  add constraint journey_videos_body_length
  check (
    body is null
    or char_length(btrim(body)) between 1 and 4000
  );

alter table public.journey_videos
  drop constraint if exists journey_videos_note_body;

alter table public.journey_videos
  add constraint journey_videos_note_body
  check (
    (source = 'note' and body is not null)
    or (source <> 'note' and body is null)
  );
