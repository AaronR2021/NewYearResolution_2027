import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { errorResponse, normalizeEmail } from './http.ts';

export function createServiceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !serviceRoleKey) {
    throw new Error('Missing Supabase service credentials');
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createUserClient(req: Request): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const authorization = req.headers.get('Authorization');

  if (!url || !anonKey) {
    throw new Error('Missing Supabase client credentials');
  }

  return createClient(url, anonKey, {
    global: { headers: { Authorization: authorization ?? '' } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireOwner(req: Request): Promise<
  | { user: User; service: SupabaseClient; profile: { id: string; email: string; timezone: string } }
  | Response
> {
  const userClient = createUserClient(req);
  const { data, error } = await userClient.auth.getUser();

  if (error || !data.user) {
    return errorResponse('Authentication required', 401);
  }

  const service = createServiceClient();
  const email = normalizeEmail(data.user.email);

  const { data: allowlistRow } = await service
    .from('owner_allowlist')
    .select('email')
    .eq('email', email)
    .maybeSingle();

  if (!allowlistRow) {
    return errorResponse('Owner access is closed', 403);
  }

  const { data: profile } = await service
    .from('profiles')
    .select('id, email, timezone')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!profile) {
    return errorResponse('Owner profile is required', 403);
  }

  return { user: data.user, service, profile };
}

export async function getSingleOwnerProfile(service: SupabaseClient) {
  const { data, error } = await service
    .from('profiles')
    .select('id, email, timezone')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
