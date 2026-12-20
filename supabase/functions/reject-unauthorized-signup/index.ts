import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';
import { createServiceClient } from '../_shared/supabase.ts';
import { normalizeEmail } from '../_shared/http.ts';

function allow() {
  return Response.json({});
}

function reject(httpCode: number, message: string) {
  return Response.json({ error: { http_code: httpCode, message } });
}

Deno.serve(async (req) => {
  const payload = await req.text();
  const secret = Deno.env.get('BEFORE_USER_CREATED_HOOK_SECRET')?.replace('v1,whsec_', '');

  if (!secret) {
    return reject(500, 'Signup hook secret is not configured.');
  }

  try {
    const webhook = new Webhook(secret);
    const event = webhook.verify(payload, Object.fromEntries(req.headers)) as {
      user?: { email?: string };
    };
    const email = normalizeEmail(event.user?.email);

    if (!email) {
      return reject(403, 'Owner signup is closed until the allowlisted Google email is configured.');
    }

    const service = createServiceClient();
    const { data } = await service
      .from('owner_allowlist')
      .select('email')
      .eq('email', email)
      .maybeSingle();

    if (!data) {
      return reject(403, 'Owner signup is closed until the allowlisted Google email is configured.');
    }

    return allow();
  } catch {
    return reject(401, 'Invalid hook signature.');
  }
});
