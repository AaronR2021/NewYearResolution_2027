import type {
  Activity,
  ActivityOverlap,
  ActivityPreset,
  Workstream,
} from '@lifeos/shared-types';
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

const PRESET_COLUMNS = 'id, user_id, workstream, name, description, is_active';
const ACTIVITY_COLUMNS =
  'id, user_id, preset_id, workstream, preset_name_snapshot, title, description, notes, activity_date, duration_minutes, started_at, ended_at, overlap_confirmed, is_milestone';

export class ActivityOverlapError extends Error {
  conflicts: ActivityOverlap[];

  constructor(conflicts: ActivityOverlap[]) {
    super('Overlapping activities require confirmation');
    this.conflicts = conflicts;
  }
}

export function isWorkstream(value: string | undefined): value is Workstream {
  return value === 'career' || value === 'startup';
}

export function readWorkstream(value: string | string[] | undefined): Workstream {
  const raw = Array.isArray(value) ? value[0] : value;
  return isWorkstream(raw) ? raw : 'career';
}

export function durationFromTimestamps(startedAt: string, endedAt: string): number | null {
  const minutes = Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 60000);
  return minutes >= 1 ? minutes : null;
}

async function readFunctionBody(error: unknown): Promise<Record<string, unknown> | null> {
  if (!(error instanceof FunctionsHttpError)) {
    return null;
  }

  const body = await error.context.json().catch(() => null);
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
}

export async function listPresets(userId: string, workstream: Workstream): Promise<ActivityPreset[]> {
  const { data, error } = await supabase
    .from('activity_presets')
    .select(PRESET_COLUMNS)
    .eq('user_id', userId)
    .eq('workstream', workstream)
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function savePreset(input: {
  userId: string;
  workstream: Workstream;
  name: string;
  description: string;
  presetId?: string;
}): Promise<ActivityPreset> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Preset name is required.');
  }

  const payload = {
    user_id: input.userId,
    workstream: input.workstream,
    name,
    description: input.description.trim() || null,
  };

  const query = input.presetId
    ? supabase
        .from('activity_presets')
        .update({ name: payload.name, description: payload.description })
        .eq('id', input.presetId)
        .eq('user_id', input.userId)
    : supabase.from('activity_presets').insert(payload);

  const { data, error } = await query.select(PRESET_COLUMNS).single();
  if (error || !data) {
    throw error ?? new Error('Could not save the preset.');
  }

  return data;
}

export async function setPresetActive(
  userId: string,
  presetId: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('activity_presets')
    .update({ is_active: isActive })
    .eq('id', presetId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

export async function deletePreset(userId: string, presetId: string): Promise<void> {
  const { error } = await supabase
    .from('activity_presets')
    .delete()
    .eq('id', presetId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

export async function listActivities(
  userId: string,
  workstream: Workstream,
  activityDate: string,
): Promise<Activity[]> {
  const { data, error } = await supabase
    .from('activities')
    .select(ACTIVITY_COLUMNS)
    .eq('user_id', userId)
    .eq('workstream', workstream)
    .eq('activity_date', activityDate)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function checkActivityOverlap(input: {
  startedAt: string;
  endedAt: string;
  excludeId?: string;
}): Promise<ActivityOverlap[]> {
  const { data, error } = await supabase.rpc('check_activity_overlap', {
    started_at: input.startedAt,
    ended_at: input.endedAt,
    exclude_id: input.excludeId ?? null,
  });

  if (error) {
    throw error;
  }

  return Array.isArray(data) ? (data as ActivityOverlap[]) : [];
}

export async function saveActivity(input: {
  id?: string;
  presetId: string | null;
  workstream: Workstream;
  title: string;
  description: string;
  notes: string;
  activityDate: string;
  durationMinutes: number;
  startedAt: string | null;
  endedAt: string | null;
  overlapConfirmed: boolean;
  isMilestone: boolean;
}): Promise<Activity> {
  const { data, error } = await supabase.functions.invoke('save-activity', {
    body: {
      id: input.id,
      preset_id: input.presetId,
      workstream: input.workstream,
      title: input.title,
      description: input.description.trim() || null,
      notes: input.notes.trim() || null,
      activity_date: input.activityDate,
      duration_minutes: input.durationMinutes,
      started_at: input.startedAt,
      ended_at: input.endedAt,
      overlap_confirmed: input.overlapConfirmed,
      is_milestone: input.isMilestone,
    },
  });

  if (error) {
    const body = await readFunctionBody(error);
    if (body && Array.isArray(body.conflicts)) {
      throw new ActivityOverlapError(body.conflicts as ActivityOverlap[]);
    }
    throw new Error(
      body && typeof body.error === 'string'
        ? body.error
        : error instanceof Error
          ? error.message
          : 'Could not save the activity.',
    );
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }

  if (!data || typeof data !== 'object' || !('activity' in data) || !data.activity) {
    throw new Error('Could not save the activity.');
  }

  return data.activity as Activity;
}

export async function deleteActivity(input: {
  userId: string;
  activityId: string;
  activityDate: string;
  workstream: Workstream;
}): Promise<void> {
  const { data, error } = await supabase
    .from('activities')
    .select('id, activity_date, workstream')
    .eq('id', input.activityId)
    .eq('user_id', input.userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('Activity not found.');
  }

  if (data.activity_date !== input.activityDate || data.workstream !== input.workstream) {
    throw new Error('This log can be deleted only for the current day.');
  }

  const { error: deleteError } = await supabase
    .from('activities')
    .delete()
    .eq('id', input.activityId)
    .eq('user_id', input.userId);

  if (deleteError) {
    throw deleteError;
  }
}
