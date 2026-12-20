import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = await req.json() as { id?: string };
  if (!payload.id) {
    return errorResponse('id is required');
  }

  const { data: photo } = await owner.service
    .from('progress_photos')
    .select('id, storage_path, user_id')
    .eq('id', payload.id)
    .maybeSingle();

  if (!photo || photo.user_id !== owner.user.id) {
    return errorResponse('Progress photo was not found', 404);
  }

  const removed = await owner.service.storage.from('gym-progress').remove([photo.storage_path]);
  const missingObject = (removed.error?.message ?? '').toLowerCase().includes('not found');
  if (removed.error && !missingObject) {
    return errorResponse(removed.error.message, 500);
  }

  const deleted = await owner.service
    .from('progress_photos')
    .delete()
    .eq('id', photo.id)
    .eq('user_id', owner.user.id);

  if (deleted.error) {
    return errorResponse(deleted.error.message, 500);
  }

  return jsonResponse({ deleted: true, id: photo.id });
});
