// Supabase Edge Function: Delete a user's account.
//
// Supports two paths:
//   1. Normal users: valid JWT in the Authorization header.
//   2. Demo user: { demoPhone } in the body matching the DEMO_PHONE secret.
//
// Deletes from:
//   1. public.app_user
//   2. auth.users (when a matching auth user exists)
//
// Deploy with: supabase functions deploy delete-account --no-verify-jwt

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

async function getUserIdByDemoPhone(
  admin: ReturnType<typeof createClient>,
  demoPhone: string,
): Promise<string | null> {
  const digits = demoPhone.replace(/\D+/g, '');

  const { data: appUserRows, error: appUserErr } = await admin
    .from('app_user')
    .select('user_id, phone')
    .limit(1000);

  if (!appUserErr && appUserRows) {
    const match = appUserRows.find((row) => (row.phone ?? '').replace(/\D+/g, '') === digits);
    if (match?.user_id) return match.user_id;
  }

  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error || !data?.users) return null;

  const match = data.users.find((user) => (user.phone ?? '').replace(/\D+/g, '') === digits);
  return match?.id ?? null;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: 'Server misconfiguration' }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let userId: string | null = null;

    // Extract and verify the JWT.
    const authHeader = req.headers.get('authorization') ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token) {
      const { data: { user }, error: authError } = await admin.auth.getUser(token);
      if (!authError && user) {
        userId = user.id;
      }
    }

    // Demo fallback: accept phone in body if it matches the configured demo phone.
    if (!userId) {
      let body: Record<string, unknown> = {};
      try {
        body = (await req.json()) as Record<string, unknown>;
      } catch {
        body = {};
      }

      const requestedDemoPhone = typeof body.demoPhone === 'string' ? body.demoPhone : null;
      const configuredDemoDigits = (Deno.env.get('DEMO_PHONE') ?? '').replace(/\D+/g, '');

      if (
        requestedDemoPhone &&
        configuredDemoDigits &&
        requestedDemoPhone.replace(/\D+/g, '') === configuredDemoDigits
      ) {
        userId = await getUserIdByDemoPhone(admin, requestedDemoPhone);
        if (!userId) {
          console.log('[delete-account] Demo user has no persisted Supabase account; returning OK');
          return json({ ok: true, noop: true });
        }
      }
    }

    if (!userId) return json({ error: 'Unauthorized' }, 401);

    console.log('[delete-account] Deleting userId:', userId);

    // 1. Delete app data row (ignore if not found).
    const { error: dataDeleteErr } = await admin.from('app_user').delete().eq('user_id', userId);
    if (dataDeleteErr) {
      console.error('[delete-account] app_user delete error:', dataDeleteErr);
      return json({ error: dataDeleteErr.message }, 500);
    }

    // 2. Delete the auth user when it exists.
    const { error: deleteErr } = await admin.auth.admin.deleteUser(userId);
    if (deleteErr) {
      console.error('[delete-account] deleteUser error:', deleteErr);
      return json({ error: deleteErr.message }, 500);
    }

    return json({ ok: true });
  } catch (err) {
    console.error('[delete-account] Unexpected error:', err);
    return json({ error: 'Internal server error' }, 500);
  }
});
