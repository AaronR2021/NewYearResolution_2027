import type { GymAttendance, ProgressPhoto, ProgressPhotoCountdown } from '@lifeos/shared-types';
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

const GYM_COLUMNS = 'id, user_id, attendance_date, attended, duration_minutes, notes';
const PHOTO_COLUMNS = 'id, user_id, storage_path, captured_at, uploaded_at, weight_kg, notes';

export type GymAttendanceStatus = 'attended' | 'not_attended' | 'not_recorded';

export function gymStatus(row: GymAttendance | null): GymAttendanceStatus {
  if (!row) {
    return 'not_recorded';
  }
  return row.attended ? 'attended' : 'not_attended';
}

export function progressPhotoUrl(storagePath: string): string {
  const { data } = supabase.storage.from('gym-progress').getPublicUrl(storagePath);
  return data.publicUrl;
}

async function readFunctionError(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const body = await error.context.json().catch(() => null);
    if (body && typeof body === 'object' && 'error' in body && body.error) {
      return String(body.error);
    }
  }

  return error instanceof Error ? error.message : 'The gym photo request failed.';
}

export async function getGymAttendance(
  userId: string,
  attendanceDate: string,
): Promise<GymAttendance | null> {
  const { data, error } = await supabase
    .from('gym_attendance')
    .select(GYM_COLUMNS)
    .eq('user_id', userId)
    .eq('attendance_date', attendanceDate)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function saveGymAttendance(input: {
  userId: string;
  attendanceDate: string;
  status: GymAttendanceStatus;
  durationMinutes: string;
  notes: string;
}): Promise<GymAttendance | null> {
  if (input.status === 'not_recorded') {
    const { error } = await supabase
      .from('gym_attendance')
      .delete()
      .eq('user_id', input.userId)
      .eq('attendance_date', input.attendanceDate);

    if (error) {
      throw error;
    }
    return null;
  }

  const duration = input.durationMinutes.trim();
  const durationMinutes = duration ? Number(duration) : null;
  if (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes <= 0)) {
    throw new Error('Duration must be a positive number of minutes.');
  }

  const { data, error } = await supabase
    .from('gym_attendance')
    .upsert(
      {
        user_id: input.userId,
        attendance_date: input.attendanceDate,
        attended: input.status === 'attended',
        duration_minutes: durationMinutes,
        notes: input.notes.trim() || null,
      },
      { onConflict: 'user_id,attendance_date' },
    )
    .select(GYM_COLUMNS)
    .single();

  if (error || !data) {
    throw error ?? new Error('Could not save gym attendance.');
  }

  return data;
}

export async function listProgressPhotos(userId: string): Promise<ProgressPhoto[]> {
  const { data, error } = await supabase
    .from('progress_photos')
    .select(PHOTO_COLUMNS)
    .eq('user_id', userId)
    .order('captured_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getProgressPhotoCountdown(): Promise<ProgressPhotoCountdown> {
  const { data, error } = await supabase.rpc('get_progress_photo_countdown');
  if (error) {
    throw error;
  }

  return data as ProgressPhotoCountdown;
}

export function isProgressPhotoUploadLocked(
  countdown: ProgressPhotoCountdown | null,
  now = new Date(),
): boolean {
  if (!countdown?.next_target_at) {
    return false;
  }

  return now.getTime() < Date.parse(countdown.next_target_at);
}

export async function uploadProgressPhoto(input: {
  userId: string;
  uri: string;
  mimeType?: string | null;
  capturedAt: string;
  weightKg: string;
  notes: string;
}): Promise<ProgressPhoto> {
  const extension = input.mimeType?.includes('png')
    ? 'png'
    : input.mimeType?.includes('webp')
      ? 'webp'
      : 'jpg';
  const storagePath = `${input.userId}/${Date.now()}.${extension}`;
  const fileResponse = await fetch(input.uri);
  const fileBody = await fileResponse.arrayBuffer();

  const uploaded = await supabase.storage.from('gym-progress').upload(storagePath, fileBody, {
    contentType: input.mimeType || 'image/jpeg',
    upsert: false,
  });

  if (uploaded.error) {
    throw uploaded.error;
  }

  const weight = input.weightKg.trim();
  const weightKg = weight ? Number(weight) : null;
  if (weightKg !== null && (!(weightKg > 0) || Number.isNaN(weightKg))) {
    throw new Error('Weight must be a positive number.');
  }

  const { data, error } = await supabase.functions.invoke('finalize-progress-photo', {
    body: {
      storage_path: storagePath,
      captured_at: input.capturedAt,
      weight_kg: weightKg,
      notes: input.notes.trim() || null,
    },
  });

  if (error) {
    await supabase.storage.from('gym-progress').remove([storagePath]);
    throw new Error(await readFunctionError(error));
  }

  if (!data || typeof data !== 'object' || !('photo' in data) || !data.photo) {
    await supabase.storage.from('gym-progress').remove([storagePath]);
    throw new Error('Could not save the progress photo.');
  }

  return data.photo as ProgressPhoto;
}

export async function deleteProgressPhoto(photoId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-progress-photo', {
    body: { id: photoId },
  });

  if (error) {
    throw new Error(await readFunctionError(error));
  }
}
