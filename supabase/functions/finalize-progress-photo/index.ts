import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';

const UPLOAD_INTERVAL_MESSAGE =
  'Progress photos can be uploaded only after 30 days have passed since the last upload.';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = await req.json() as {
    storage_path?: string;
    captured_at?: string;
    weight_kg?: number | null;
    notes?: string | null;
  };

  const storagePath = payload.storage_path?.trim() ?? '';
  if (!storagePath || !payload.captured_at) {
    return errorResponse('storage_path and captured_at are required');
  }

  if (!storagePath.startsWith(`${owner.user.id}/`)) {
    return errorResponse('Photo path must belong to the owner', 403);
  }

  const folder = storagePath.split('/').slice(0, -1).join('/');
  const fileName = storagePath.split('/').at(-1);
  const listed = await owner.service.storage.from('gym-progress').list(folder, {
    search: fileName,
  });

  const objectExists = (listed.data ?? []).some((item) => item.name === fileName);
  if (listed.error || !objectExists) {
    return errorResponse('Progress photo object was not found', 404);
  }

  const countdown = await owner.service.rpc('get_progress_photo_countdown');
  const nextTargetAt =
    countdown.data && typeof countdown.data === 'object' && 'next_target_at' in countdown.data
      ? countdown.data.next_target_at
      : null;

  if (typeof nextTargetAt === 'string' && Date.parse(nextTargetAt) > Date.now()) {
    await owner.service.storage.from('gym-progress').remove([storagePath]);
    return errorResponse(UPLOAD_INTERVAL_MESSAGE, 409);
  }

  const inserted = await owner.service
    .from('progress_photos')
    .insert({
      user_id: owner.user.id,
      storage_path: storagePath,
      captured_at: payload.captured_at,
      uploaded_at: new Date().toISOString(),
      weight_kg: payload.weight_kg ?? null,
      notes: payload.notes ?? null,
    })
    .select('*')
    .single();

  if (inserted.error || !inserted.data) {
    await owner.service.storage.from('gym-progress').remove([storagePath]);
    const message = inserted.error?.message ?? 'Could not save progress photo';
    const tooSoon = message.includes('30 days have passed');
    return errorResponse(tooSoon ? UPLOAD_INTERVAL_MESSAGE : message, tooSoon ? 409 : 500);
  }

  return jsonResponse({ photo: inserted.data });
});
