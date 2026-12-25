import type { JourneyVideo } from '@lifeos/shared-types';

import { supabase } from '@/lib/supabase';

const VIDEO_COLUMNS = 'id, user_id, youtube_url, video_id, title, thumbnail_url, created_at';

export function youtubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      return parsed.pathname.split('/').filter(Boolean)[0] ?? null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/')) {
        return parsed.pathname.split('/').filter(Boolean)[1] ?? null;
      }
      return parsed.searchParams.get('v');
    }
  } catch {
    return null;
  }

  return null;
}

export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export async function fetchYoutubeTitle(videoId: string): Promise<string> {
  const response = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeWatchUrl(videoId))}&format=json`,
  );

  if (!response.ok) {
    throw new Error('Could not read the YouTube title.');
  }

  const payload = (await response.json()) as { title?: string };
  const title = payload.title?.trim();
  if (!title) {
    throw new Error('Could not read the YouTube title.');
  }

  return title;
}

export async function listJourneyVideos(userId: string): Promise<JourneyVideo[]> {
  const { data, error } = await supabase
    .from('journey_videos')
    .select(VIDEO_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function saveJourneyVideo(input: {
  userId: string;
  youtubeUrl: string;
}): Promise<JourneyVideo> {
  const videoId = youtubeVideoId(input.youtubeUrl);
  if (!videoId) {
    throw new Error('Enter a valid YouTube link.');
  }

  const title = await fetchYoutubeTitle(videoId);
  const { data, error } = await supabase
    .from('journey_videos')
    .insert({
      user_id: input.userId,
      youtube_url: youtubeWatchUrl(videoId),
      video_id: videoId,
      title,
      thumbnail_url: youtubeThumbnailUrl(videoId),
    })
    .select(VIDEO_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the YouTube link.');
  }

  return data;
}

export async function deleteJourneyVideo(userId: string, videoId: string): Promise<void> {
  const { error } = await supabase
    .from('journey_videos')
    .delete()
    .eq('user_id', userId)
    .eq('id', videoId);

  if (error) {
    throw error;
  }
}
