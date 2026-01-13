// Supabase Edge Function: Simulated phone login (no SMS verification).
//
// Dev-only: returns an HS256 session token for the given phone number.
// Secret:
// - JWT_SECRET: HS256 secret for signing the simulated session token

import { SignJWT } from 'npm:jose@5.9.6';

function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      ...(init.headers ?? {}),
    },
  });
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, '').trim();
}

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function uuidFromHex32(hex32: string): string {
  // 32 hex chars -> UUID format 8-4-4-4-12
  return `${hex32.slice(0, 8)}-${hex32.slice(8, 12)}-${hex32.slice(12, 16)}-${hex32.slice(16, 20)}-${hex32.slice(20)}`;
}

async function deterministicUserId(phone: string): Promise<string> {
  const data = new TextEncoder().encode(`hyxpert:${phone}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex64 = hex(digest);
  const hex32 = hex64.slice(0, 32);
  return uuidFromHex32(hex32);
}

type Body = { phone?: string };

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
    });
  }

  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, { status: 405 });

  const JWT_SECRET = Deno.env.get('JWT_SECRET');
  if (!JWT_SECRET) {
    return json({ error: 'Missing JWT_SECRET secret' }, { status: 500 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const phone = typeof body.phone === 'string' ? normalizePhone(body.phone) : '';
  if (!phone) return json({ error: 'Missing phone' }, { status: 400 });

  const userId = await deterministicUserId(phone);

  const now = Math.floor(Date.now() / 1000);
  const exp = now + 60 * 60 * 24 * 7; // 7 days

  const supabaseJwt = await new SignJWT({
    role: 'authenticated',
    phone,
    provider: 'phone',
    provider_id: phone,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .setSubject(userId)
    .setIssuer('supabase')
    .setAudience('authenticated')
    .sign(new TextEncoder().encode(JWT_SECRET));

  return json({ supabaseJwt, userId, phone });
});
