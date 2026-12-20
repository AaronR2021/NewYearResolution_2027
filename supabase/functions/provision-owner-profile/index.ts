import { createServiceClient, createUserClient } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse, normalizeEmail } from '../_shared/http.ts';

const HABIT_NAMES = ['Klimless', 'No smoking', 'No social media scrolling', 'Gym'];

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const userClient = createUserClient(req);
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) {
    return errorResponse('Authentication required', 401);
  }

  const service = createServiceClient();
  const email = normalizeEmail(data.user.email);
  const { data: allowlistRow, error: allowlistError } = await service
    .from('owner_allowlist')
    .select('email')
    .eq('email', email)
    .maybeSingle();

  if (allowlistError) {
    return errorResponse(allowlistError.message, 500);
  }

  if (!allowlistRow) {
    return errorResponse('Owner access is closed', 403);
  }

  const { data: existing, error: existingError } = await service
    .from('profiles')
    .select('id, email, timezone')
    .eq('id', data.user.id)
    .maybeSingle();

  if (existingError) {
    return errorResponse(existingError.message, 500);
  }

  let profile = existing;
  if (!profile) {
    const inserted = await service
      .from('profiles')
      .insert({
        id: data.user.id,
        email,
        name: data.user.user_metadata?.full_name ?? data.user.user_metadata?.name ?? null,
        avatar_url: data.user.user_metadata?.avatar_url ?? null,
        timezone: 'Asia/Kolkata',
      })
      .select('id, email, timezone')
      .single();

    if (inserted.error || !inserted.data) {
      return errorResponse(inserted.error?.message ?? 'Could not create owner profile', 500);
    }
    profile = inserted.data;
  }

  const { data: habits, error: habitsError } = await service
    .from('habits')
    .select('id')
    .eq('user_id', data.user.id)
    .limit(1);

  if (habitsError) {
    return errorResponse(habitsError.message, 500);
  }

  if (!habits || habits.length === 0) {
    const seeded = await service.from('habits').insert(
      HABIT_NAMES.map((name) => ({
        user_id: data.user.id,
        name,
        is_active: true,
      })),
    );
    if (seeded.error) {
      return errorResponse(seeded.error.message, 500);
    }
  }

  return jsonResponse({ profile });
});
