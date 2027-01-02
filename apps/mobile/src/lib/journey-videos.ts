import type { JourneyVideo } from '@lifeos/shared-types';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { supabase } from '@/lib/supabase';

const VIDEO_COLUMNS =
  'id, user_id, youtube_url, video_id, title, thumbnail_url, source, storage_path, body, created_at';
const TIMELINE_IMAGE_BUCKET = 'timeline-images';
const TIMELINE_IMAGE_MAX_EDGE = 1600;
const TIMELINE_IMAGE_QUALITY = 0.82;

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

function normalizeHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return null;
  }
}

function readMetaContent(html: string, key: string): string | null {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, 'i'),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    const value = match?.[1]?.trim();
    if (value) {
      return value.replace(/&amp;/g, '&');
    }
  }

  return null;
}

function substackLinkId(url: string): string {
  const parsed = new URL(url);
  const slug = parsed.pathname.split('/').filter(Boolean).at(-1) ?? parsed.hostname;
  return slug.slice(0, 200);
}

function looksLikeSubstack(html: string, url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'substack.com' || host.endsWith('.substack.com')) {
      return true;
    }
  } catch {
    return false;
  }

  return /substackcdn\.com|substack-post-media|generator["'][^>]*substack/i.test(html);
}

async function fetchSubstackPreview(rawUrl: string): Promise<{
  url: string;
  id: string;
  title: string;
  thumbnailUrl: string;
}> {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    throw new Error('Enter a valid YouTube or Substack link.');
  }

  const response = await fetch(normalized, {
    headers: {
      Accept: 'text/html',
      'User-Agent': 'LifeOS/1.0',
    },
  });

  if (!response.ok) {
    throw new Error('Could not read the Substack link.');
  }

  const servedBy = response.headers.get('x-served-by') ?? '';
  const publication = response.headers.get('x-sub') ?? '';
  const html = await response.text();
  const headerLooksLikeSubstack =
    servedBy.toLowerCase().includes('substack') || Boolean(publication);
  if (!headerLooksLikeSubstack && !looksLikeSubstack(html, response.url || normalized)) {
    throw new Error('Enter a valid YouTube or Substack link.');
  }

  const title = readMetaContent(html, 'og:title') ?? readMetaContent(html, 'twitter:title');
  const thumbnailUrl = readMetaContent(html, 'og:image') ?? readMetaContent(html, 'twitter:image');
  if (!title || !thumbnailUrl) {
    throw new Error('Could not read the Substack title or thumbnail.');
  }

  const finalUrl = response.url || normalized;
  return {
    url: finalUrl,
    id: substackLinkId(finalUrl),
    title,
    thumbnailUrl,
  };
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

type JourneyVideoInsert = {
  user_id: string;
  youtube_url: string;
  video_id: string;
  title: string;
  thumbnail_url: string;
  source: 'youtube' | 'substack' | 'image' | 'note';
  storage_path?: string | null;
  body?: string | null;
};

export function timelineImageUrl(storagePath: string): string {
  const { data } = supabase.storage.from(TIMELINE_IMAGE_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export async function compressTimelineImage(input: {
  uri: string;
  width?: number | null;
  height?: number | null;
}): Promise<{ uri: string; width: number; height: number }> {
  const width = input.width ?? 0;
  const height = input.height ?? 0;
  const longestEdge = Math.max(width, height);
  const actions =
    longestEdge > TIMELINE_IMAGE_MAX_EDGE
      ? [
          width >= height
            ? { resize: { width: TIMELINE_IMAGE_MAX_EDGE } }
            : { resize: { height: TIMELINE_IMAGE_MAX_EDGE } },
        ]
      : [];

  return manipulateAsync(input.uri, actions, {
    compress: TIMELINE_IMAGE_QUALITY,
    format: SaveFormat.JPEG,
  });
}

export async function saveJourneyVideo(input: {
  userId: string;
  url: string;
}): Promise<JourneyVideo> {
  const videoId = youtubeVideoId(input.url);
  const payload: JourneyVideoInsert = videoId
    ? {
        user_id: input.userId,
        youtube_url: youtubeWatchUrl(videoId),
        video_id: videoId,
        title: await fetchYoutubeTitle(videoId),
        thumbnail_url: youtubeThumbnailUrl(videoId),
        source: 'youtube',
      }
    : await fetchSubstackPreview(input.url).then((preview) => ({
        user_id: input.userId,
        youtube_url: preview.url,
        video_id: preview.id,
        title: preview.title,
        thumbnail_url: preview.thumbnailUrl,
        source: 'substack',
      }));

  const { data, error } = await supabase
    .from('journey_videos')
    .insert(payload)
    .select(VIDEO_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the link.');
  }

  return data;
}

export async function saveJourneyImage(input: {
  userId: string;
  title: string;
  uri: string;
  width?: number | null;
  height?: number | null;
}): Promise<JourneyVideo> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Enter a title.');
  }
  if (title.length > 300) {
    throw new Error('Title must be 300 characters or fewer.');
  }

  const compressed = await compressTimelineImage({
    uri: input.uri,
    width: input.width,
    height: input.height,
  });
  const storagePath = `${input.userId}/${Date.now()}.jpg`;
  const fileResponse = await fetch(compressed.uri);
  const fileBody = await fileResponse.arrayBuffer();

  const uploaded = await supabase.storage.from(TIMELINE_IMAGE_BUCKET).upload(storagePath, fileBody, {
    contentType: 'image/jpeg',
    upsert: false,
  });

  if (uploaded.error) {
    throw uploaded.error;
  }

  const publicUrl = timelineImageUrl(storagePath);
  const { data, error } = await supabase
    .from('journey_videos')
    .insert({
      user_id: input.userId,
      youtube_url: publicUrl,
      video_id: storagePath.replace(/[^a-zA-Z0-9]/g, '').slice(0, 200) || `img${Date.now()}`,
      title,
      thumbnail_url: publicUrl,
      source: 'image',
      storage_path: storagePath,
    } satisfies JourneyVideoInsert)
    .select(VIDEO_COLUMNS)
    .single();

  if (error || !data) {
    await supabase.storage.from(TIMELINE_IMAGE_BUCKET).remove([storagePath]);
    throw error ?? new Error('Could not save the image.');
  }

  return data;
}

export async function saveJourneyNote(input: {
  userId: string;
  body: string;
}): Promise<JourneyVideo> {
  const body = input.body.trim();
  if (!body) {
    throw new Error('Enter a note.');
  }
  if (body.length > 4000) {
    throw new Error('Note must be 4000 characters or fewer.');
  }

  const noteId = `${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
  const title = body.length > 300 ? `${body.slice(0, 297).trimEnd()}...` : body;
  const { data, error } = await supabase
    .from('journey_videos')
    .insert({
      user_id: input.userId,
      youtube_url: `https://lifeos.app/notes/${noteId}`,
      video_id: noteId.slice(0, 200),
      title,
      thumbnail_url: 'note',
      source: 'note',
      body,
    } satisfies JourneyVideoInsert)
    .select(VIDEO_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save the note.');
  }

  return data;
}

export async function deleteJourneyVideo(
  userId: string,
  videoId: string,
  storagePath?: string | null,
): Promise<void> {
  const { error } = await supabase
    .from('journey_videos')
    .delete()
    .eq('user_id', userId)
    .eq('id', videoId);

  if (error) {
    throw error;
  }

  if (storagePath) {
    await supabase.storage.from(TIMELINE_IMAGE_BUCKET).remove([storagePath]);
  }
}
