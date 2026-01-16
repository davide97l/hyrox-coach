// Supabase Edge Function: Save/load user state
// 
// Purpose:
// 1. Verify Supabase session JWT (signed with JWT_SECRET)
// 2. Extract user_id from verified token
// 3. Read/write user data in app_user table
//
// Secrets:
// - SUPABASE_SECRET_KEY: service_role key for DB access
// - JWT_SECRET: HS256 secret to verify session tokens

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

function requiredEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

function supabaseSecretKey(): string {
  const preferred = Deno.env.get('SUPABASE_SECRET_KEY');
  if (preferred) return preferred;
  const legacy = Deno.env.get('SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  throw new Error('Missing env var: SUPABASE_SECRET_KEY');
}

// Extract and verify JWT from Authorization header
async function verifyJWT(authHeader: string | null, jwtSecret: string): Promise<Record<string, unknown> | null> {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  const token = parts[1];
  const secretBytes = new TextEncoder().encode(jwtSecret);

  try {
    const verified = await jwtVerify(token, secretBytes, {
      algorithms: ['HS256'],
    });
    return verified.payload as Record<string, unknown>;
  } catch (error) {
    console.error('[user-state] JWT verification failed:', error);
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

    // Get required secrets
    const jwtSecret = requiredEnv('JWT_SECRET', Deno.env.get('JWT_SECRET'));
    const supabaseUrl = requiredEnv('SUPABASE_URL', Deno.env.get('SUPABASE_URL'));
    const secretKey = supabaseSecretKey();

    const supabase = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Verify JWT from Authorization header
    const authHeader = req.headers.get('authorization');
    const jwtPayload = await verifyJWT(authHeader, jwtSecret);
    
    if (!jwtPayload || !jwtPayload.sub) {
      return json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = jwtPayload.sub as string;
    const provider = typeof jwtPayload.provider === 'string' ? jwtPayload.provider : 'authing';
    const providerId = typeof jwtPayload.provider_id === 'string' ? jwtPayload.provider_id : null;
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('app_user')
        .select('data')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('[user-state] GET error:', error);
        return json({ error: error.message }, { status: 500 });
      }

      return json({ data: data?.data ?? null }, { status: 200 });
    }

    if (req.method === 'POST') {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, { status: 400 });
      }

      if (!body || typeof body !== 'object') {
        return json({ error: 'Invalid body' }, { status: 400 });
      }

      const rec = body as Record<string, unknown>;
      const phone = typeof rec.phone === 'string' ? rec.phone : null;
      const state = rec.state as unknown;

      if (providerId) {
        const { error } = await supabase
          .from('app_user')
          .upsert(
            {
              user_id: userId,
              phone: phone || null,
              provider,
              provider_id: providerId,
              data: state ?? {},
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );

        if (error) {
          console.error('[user-state] POST error:', error);
          return json({ error: error.message }, { status: 500 });
        }
      } else {
        const { error } = await supabase
          .from('app_user')
          .update({
            phone: phone || null,
            data: state ?? {},
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId);

        if (error) {
          console.error('[user-state] POST error:', error);
          return json({ error: error.message }, { status: 500 });
        }
      }

      return json({ ok: true }, { status: 200 });
    }

    return json({ error: 'Method not allowed' }, { status: 405 });
  } catch (e) {
    console.error('[user-state] Unexpected error:', e);
    return json({ error: `Internal error: ${String(e)}` }, { status: 500 });
  }
});
