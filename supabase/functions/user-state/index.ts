// Supabase Edge Function: Load/save user state via server-side DB access.
//
// The app uses a simulated login that mints an HS256 token, so PostgREST cannot be used.
// Reads/writes go through this function which verifies the HS256 token and uses a secret key
// server-side to access Postgres.
//
// Secrets (Supabase Function secrets):
// - JWT_SECRET: signs/verifies the simulated session token
// - SUPABASE_SECRET_KEY: Supabase "service_role" key (server-side only)

import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { jwtVerify } from 'npm:jose@5.9.6';

function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      ...(init.headers ?? {}),
    },
  });
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? req.headers.get('Authorization');
  if (!auth) return null;
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

function requiredEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

function supabaseSecretKey(): string {
  // Preferred name (matches Supabase dashboard guidance).
  const preferred = Deno.env.get('SUPABASE_SECRET_KEY');
  if (preferred) return preferred;

  // Back-compat: older deployments used SERVICE_ROLE_KEY.
  const legacy = Deno.env.get('SERVICE_ROLE_KEY');
  if (legacy) return legacy;

  throw new Error('Missing env var: SUPABASE_SECRET_KEY');
}

type SessionClaims = {
  sub?: string;
  phone?: string;
  role?: string;
  provider?: string;
  provider_id?: string;
};

async function verifySessionToken(token: string): Promise<{
  userId: string;
  phone: string | null;
  provider: string | null;
  providerId: string | null;
}> {
  const JWT_SECRET = requiredEnv('JWT_SECRET', Deno.env.get('JWT_SECRET'));
  const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET));
  const claims = payload as unknown as SessionClaims;

  if (!claims.sub || typeof claims.sub !== 'string') {
    throw new Error('Invalid token: missing sub');
  }

  const phone = typeof claims.phone === 'string' ? claims.phone : null;
  const provider = typeof claims.provider === 'string' ? claims.provider : null;
  const providerId = typeof claims.provider_id === 'string' ? claims.provider_id : null;
  return { userId: claims.sub, phone, provider, providerId };
}

async function ensureUser(args: {
  supabase: ReturnType<typeof createClient>;
  userId: string;
  phone: string | null;
  provider: string | null;
  providerId: string | null;
}) {
  const { supabase, userId, phone, provider, providerId } = args;

  // Single upsert: ensure user exists with provider identity
  if (!provider || !providerId) {
    throw new Error('Provider and provider_id are required');
  }

  const { error } = await supabase
    .from('app_user')
    .upsert(
      {
        user_id: userId,
        provider,
        provider_id: providerId,
        phone: phone || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

  if (error) throw new Error(error.message);
}

function parseUserIdFromUrl(req: Request): string | null {
  try {
    const url = new URL(req.url);
    const userId = url.searchParams.get('userId');
    return userId && userId.trim() ? userId.trim() : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        },
      });
    }

    const token = getBearerToken(req);
    if (!token) return json({ error: 'Missing Authorization bearer token' }, { status: 401 });

    let session: { userId: string; phone: string | null; provider: string | null; providerId: string | null };
    try {
      session = await verifySessionToken(token);
    } catch (e) {
      return json({ error: `Invalid session token: ${String(e)}` }, { status: 401 });
    }

    const supabaseUrl = requiredEnv('SUPABASE_URL', Deno.env.get('SUPABASE_URL'));
    const secretKey = supabaseSecretKey();

    const supabase = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    try {
      await ensureUser({
        supabase,
        userId: session.userId,
        phone: session.phone,
        provider: session.provider,
        providerId: session.providerId,
      });
    } catch (e) {
      return json({ error: `Failed to ensure user: ${String(e)}` }, { status: 500 });
    }

    if (req.method === 'GET') {
      const requestedUserId = parseUserIdFromUrl(req);
      if (requestedUserId && requestedUserId !== session.userId) {
        return json({ error: 'userId mismatch' }, { status: 403 });
      }

      const { data, error } = await supabase
        .from('app_user')
        .select('data')
        .eq('user_id', session.userId)
        .maybeSingle();

      if (error) return json({ error: error.message }, { status: 500 });
      return json({ data: data?.data ?? null }, { status: 200 });
    }

    if (req.method === 'POST') {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, { status: 400 });
      }

      if (!body || typeof body !== 'object') return json({ error: 'Invalid body' }, { status: 400 });
      const rec = body as Record<string, unknown>;

      const requestedUserId = typeof rec.userId === 'string' ? rec.userId : null;
      const state = rec.state as unknown;

      if (requestedUserId && requestedUserId !== session.userId) {
        return json({ error: 'userId mismatch' }, { status: 403 });
      }

      const phone = session.phone ?? (typeof rec.phone === 'string' ? rec.phone : null);
      const provider = session.provider;
      const providerId = session.providerId;

      if (!provider || !providerId) {
        return json({ error: 'Missing provider/provider_id' }, { status: 400 });
      }

      const { error } = await supabase
        .from('app_user')
        .upsert(
          {
            user_id: session.userId,
            provider,
            provider_id: providerId,
            phone,
            data: state ?? {},
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (error) return json({ error: error.message }, { status: 500 });
      return json({ ok: true }, { status: 200 });
    }

    return json({ error: 'Method not allowed' }, { status: 405 });
  } catch (e) {
    console.error('Unhandled error in user-state function:', e);
    return json({ error: `Internal error: ${String(e)}` }, { status: 500 });
  }
});
