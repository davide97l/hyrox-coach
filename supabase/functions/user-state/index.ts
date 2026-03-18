// Supabase Edge Function: Save/load user state
//
// Auto-injected env vars used (zero manual secret setup):
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
//
// Auth: uses supabase.auth.getUser(token) to verify the JWT server-side.
// No JWT_SECRET needed — Supabase verifies the token internally.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

function extractToken(req: Request): string | null {
  const h = req.headers.get('authorization');
  if (!h) return null;
  const parts = h.split(' ');
  return parts.length === 2 && parts[0] === 'Bearer' ? parts[1] : null;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[user-state] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
      return json({ error: 'Server misconfiguration' }, 500);
    }

    // Service-role client bypasses RLS — used for all DB operations.
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Verify JWT via Supabase Auth (no secret needed — server-side check).
    const token = extractToken(req);
    if (!token) {
      console.warn('[user-state] Missing Bearer token');
      return json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user: authUser }, error: authError } = await admin.auth.getUser(token);
    if (authError || !authUser) {
      console.warn('[user-state] auth.getUser failed:', authError?.message ?? 'no user');
      return json({ error: 'Unauthorized' }, 401);
    }

    const userId = authUser.id;
    const phone = authUser.phone || null;
    const email = authUser.email || null;
    console.log('[user-state]', req.method, 'userId:', userId, 'phone:', phone, 'email:', email);

    // ── GET: load state ──
    if (req.method === 'GET') {
      const { data, error } = await admin
        .from('app_user')
        .select('data')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('[user-state] GET db error:', error);
        return json({ error: error.message }, 500);
      }
      return json({ data: data?.data ?? null });
    }

    // ── POST: save state ──
    if (req.method === 'POST') {
      let body: Record<string, unknown>;
      try {
        const raw = await req.json();
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw 0;
        body = raw as Record<string, unknown>;
      } catch {
        return json({ error: 'Invalid JSON body' }, 400);
      }

      // Phone/email: prefer values from the verified auth user
      const finalPhone = phone ?? (typeof body.phone === 'string' ? body.phone : null);
      const state = body.state as unknown;

      const { error } = await admin
        .from('app_user')
        .upsert(
          {
            user_id: userId,
            phone: finalPhone || null,
            email: email || null,
            provider: 'supabase',
            provider_id: userId,
            data: state ?? {},
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        );

      if (error) {
        console.error('[user-state] POST upsert error:', error);
        return json({ error: error.message }, 500);
      }

      console.log('[user-state] saved OK for', userId);
      return json({ ok: true });
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (e) {
    console.error('[user-state] Unexpected:', e);
    return json({ error: `Internal error: ${String(e)}` }, 500);
  }
});
