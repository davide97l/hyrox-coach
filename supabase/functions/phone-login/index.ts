// Supabase Edge Function: Phone login with Authing verification.
//
// Purpose:
// 1. Accept Authing phone login credentials (phone + OTP code)
// 2. Verify credentials with Authing.cn SDK
// 3. Verify Authing JWT token via JWKS
// 4. Mint Supabase session JWT with Authing user identity
// 5. Store user in app_user table with provider mapping
//
// Secrets:
// - JWT_SECRET: HS256 secret for signing Supabase session tokens
// - AUTHING_APP_HOST: Authing instance URL (e.g., https://xxx.authing.cn)
// - AUTHING_APP_ID: Authing application ID
// - AUTHING_SECRET: Authing app secret (for token verification)
// - SUPABASE_SECRET_KEY: Supabase service role key

import { SignJWT, createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from 'npm:jose@5.9.6';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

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

function requiredEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

// JWKS verification - fetch and verify Authing token via public keys
async function verifyAuthingToken(token: string): Promise<Record<string, unknown>> {
  const authingAppHost = requiredEnv('AUTHING_APP_HOST', Deno.env.get('AUTHING_APP_HOST'));
  const authingAppId = requiredEnv('AUTHING_APP_ID', Deno.env.get('AUTHING_APP_ID'));
  const authingSecret = Deno.env.get('AUTHING_SECRET');

  const header = decodeProtectedHeader(token);
  const alg = header.alg || 'RS256';

  // HS256 tokens are signed with app secret (AUTHING_SECRET)
  if (alg === 'HS256') {
    if (!authingSecret) {
      throw new Error('Missing AUTHING_SECRET for HS256 token verification');
    }
    try {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(authingSecret),
        {
          algorithms: ['HS256'],
          issuer: authingAppHost.replace(/\/$/, ''),
          audience: authingAppId,
        }
      );
      return payload as Record<string, unknown>;
    } catch (error) {
      console.error('[phone-login] HS256 token verification failed:', error);
      throw new Error(`Token verification failed: ${String(error)}`);
    }
  }

  // Use jose's built-in JWKS support for RS256
  const jwksUrl = `${authingAppHost.replace(/\/$/, '')}/oidc/.well-known/jwks.json`;

  try {
    const JWKS = createRemoteJWKSet(new URL(jwksUrl));
    const { payload } = await jwtVerify(token, JWKS, {
      algorithms: ['RS256'],
      issuer: authingAppHost.replace(/\/$/, ''),
      audience: authingAppId,
    });
    return payload as Record<string, unknown>;
  } catch (error) {
    console.error('[phone-login] RS256 token verification failed:', error);
    throw new Error(`Token verification failed: ${String(error)}`);
  }
}

interface LoginRequest {
  authingAccessToken?: string;
  authingUserId?: string;
  phone?: string;
  email?: string;
  phoneCountryCode?: string;
}

interface LoginResponse {
  supabaseJwt: string;
  userId: string;
  phone?: string;
  email?: string;
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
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

    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed' }, { status: 405 });
    }

    // Get required secrets
    const jwtSecret = requiredEnv('JWT_SECRET', Deno.env.get('JWT_SECRET'));
    const supabaseUrl = requiredEnv('SUPABASE_URL', Deno.env.get('SUPABASE_URL'));
    const secretKey = requiredEnv('SUPABASE_SECRET_KEY', Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SERVICE_ROLE_KEY'));

    // Parse request body
    let body: LoginRequest;
    try {
      body = (await req.json()) as LoginRequest;
    } catch {
      return json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const authingAccessToken = body.authingAccessToken || '';
    const authingUserId = body.authingUserId || '';
    const phone = body.phone ? normalizePhone(body.phone) : '';
    const email = body.email || '';

    if (!authingAccessToken || !authingUserId) {
      return json({ error: 'Missing authingAccessToken or authingUserId' }, { status: 400 });
    }

    // Require either phone or email
    if (!phone && !email) {
      return json({ error: 'Missing phone or email' }, { status: 400 });
    }

    // Verify Authing token
    let authingPayload: Record<string, unknown>;
    try {
      authingPayload = await verifyAuthingToken(authingAccessToken);
    } catch (error) {
      console.error('[phone-login] Token verification failed:', error);
      return json({ error: 'Invalid Authing token' }, { status: 401 });
    }

    // Verify the token subject matches the provided userId
    if (authingPayload.sub !== authingUserId) {
      console.error('[phone-login] Token subject mismatch: expected', authingUserId, 'got', authingPayload.sub);
      return json({ error: 'Token subject mismatch' }, { status: 401 });
    }

    // Resolve or create a UUID user_id for Supabase
    const supabase = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let userId: string;
    const { data: existingUser, error: existingError } = await supabase
      .from('app_user')
      .select('user_id')
      .eq('provider', 'authing')
      .eq('provider_id', authingUserId)
      .maybeSingle();

    if (existingError) {
      console.error('[phone-login] Failed to fetch existing user:', existingError);
      return json({ error: 'Failed to resolve user' }, { status: 500 });
    }

    if (existingUser?.user_id) {
      userId = existingUser.user_id as string;
    } else {
      userId = crypto.randomUUID();
    }

    // Mint Supabase session JWT
    const now = Math.floor(Date.now() / 1000);
    const exp = now + 60 * 60 * 24 * 7; // 7 days

    const claims: Record<string, unknown> = {
      sub: userId,
      provider: 'authing',
      provider_id: authingUserId,
      role: 'authenticated',
    };

    if (phone) claims.phone = phone;
    if (email) claims.email = email;

    const supabaseJwt = await new SignJWT(claims)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt(now)
      .setExpirationTime(exp)
      .setIssuer('supabase')
      .setAudience('authenticated')
      .sign(new TextEncoder().encode(jwtSecret));

    // Create/update user in database without overwriting existing data.
    if (existingUser?.user_id) {
      const { error: updateError } = await supabase
        .from('app_user')
        .update({
          phone: phone || null,
          email: email || null,
          provider: 'authing',
          provider_id: authingUserId,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (updateError) {
        console.error('[phone-login] Database error:', updateError);
        return json({ error: 'Failed to save user' }, { status: 500 });
      }
    } else {
      const { error: insertError } = await supabase
        .from('app_user')
        .insert({
          user_id: userId,
          phone: phone || null,
          email: email || null,
          provider: 'authing',
          provider_id: authingUserId,
          data: {},
          updated_at: new Date().toISOString(),
        });

      if (insertError) {
        console.error('[phone-login] Database error:', insertError);
        return json({ error: 'Failed to save user' }, { status: 500 });
      }
    }

    const response: LoginResponse = {
      supabaseJwt,
      userId,
    };
    if (phone) response.phone = phone;
    if (email) response.email = email;
    return json(response);
  } catch (error) {
    console.error('[phone-login] Unexpected error:', error);
    return json({ error: `Internal error: ${String(error)}` }, { status: 500 });
  }
});
