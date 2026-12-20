import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';

type ActivityPayload = {
  id?: string;
  preset_id?: string | null;
  workstream?: string;
  title?: string;
  description?: string | null;
  notes?: string | null;
  activity_date?: string;
  duration_minutes?: number;
  started_at?: string | null;
  ended_at?: string | null;
  overlap_confirmed?: boolean;
  is_milestone?: boolean;
};

function durationFromTimestamps(startedAt: string, endedAt: string): number | null {
  const elapsedSeconds = (Date.parse(endedAt) - Date.parse(startedAt)) / 1000;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) {
    return null;
  }
  const minutes = Math.floor(elapsedSeconds / 60);
  return minutes >= 1 ? minutes : null;
}

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = (await req.json()) as ActivityPayload;
  const title = payload.title?.trim() ?? '';
  const workstream = payload.workstream ?? '';
  const activityDate = payload.activity_date ?? '';

  if (!title || !['career', 'startup'].includes(workstream) || !activityDate) {
    return errorResponse('title, workstream, and activity_date are required');
  }

  let durationMinutes = payload.duration_minutes ?? 0;
  if (payload.started_at && payload.ended_at) {
    const derived = durationFromTimestamps(payload.started_at, payload.ended_at);
    if (derived === null) {
      return errorResponse('Timestamped activities must last at least 1 minute');
    }
    durationMinutes = derived;
  } else if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    return errorResponse('duration_minutes must be a positive integer when timestamps are incomplete');
  }

  let presetName: string | null = null;
  if (payload.preset_id) {
    const { data: preset } = await owner.service
      .from('activity_presets')
      .select('id, name, workstream')
      .eq('id', payload.preset_id)
      .eq('user_id', owner.user.id)
      .maybeSingle();

    if (!preset) {
      return errorResponse('Preset was not found for this owner', 404);
    }
    presetName = preset.name;
  }

  if (payload.started_at && payload.ended_at) {
    const { data: conflicts } = await owner.service
      .from('activities')
      .select('id, title, workstream, started_at, ended_at')
      .eq('user_id', owner.user.id)
      .not('started_at', 'is', null)
      .not('ended_at', 'is', null)
      .lt('started_at', payload.ended_at)
      .gt('ended_at', payload.started_at);

    const overlapping = (conflicts ?? []).filter((row) => row.id !== payload.id);
    if (overlapping.length > 0 && !payload.overlap_confirmed) {
      return jsonResponse({ error: 'Overlapping activities require confirmation', conflicts: overlapping }, 409);
    }
  }

  const row = {
    user_id: owner.user.id,
    preset_id: payload.preset_id ?? null,
    workstream,
    preset_name_snapshot: presetName,
    title,
    description: payload.description ?? null,
    notes: payload.notes ?? null,
    activity_date: activityDate,
    duration_minutes: durationMinutes,
    started_at: payload.started_at ?? null,
    ended_at: payload.ended_at ?? null,
    overlap_confirmed: Boolean(payload.overlap_confirmed),
    is_milestone: Boolean(payload.is_milestone),
  };

  const query = payload.id
    ? owner.service.from('activities').update(row).eq('id', payload.id).eq('user_id', owner.user.id)
    : owner.service.from('activities').insert(row);

  const saved = await query.select('*').single();
  if (saved.error || !saved.data) {
    return errorResponse(saved.error?.message ?? 'Could not save activity', 500);
  }

  return jsonResponse({ activity: saved.data });
});
