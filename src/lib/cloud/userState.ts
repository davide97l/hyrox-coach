import { supabase } from '@/lib/supabaseClient';

async function freshJwt(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new Error('Not authenticated');

  // If the token is expired or will expire within 60 s, force a refresh.
  // autoRefreshToken's timer can be killed when the app is backgrounded on iOS.
  const expiresAt = data.session.expires_at; // unix seconds
  if (expiresAt && Math.floor(Date.now() / 1000) >= expiresAt - 60) {
    const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
    if (refreshErr || !refreshed.session) throw new Error('Session refresh failed');
    return refreshed.session.access_token;
  }

  return data.session.access_token;
}

function requiredEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

function userStateUrl(): string {
  const base = requiredEnv('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL as string | undefined);
  return `${base.replace(/\/$/, '')}/functions/v1/user-state`;
}

function anonKey(): string {
  return requiredEnv('VITE_SUPABASE_ANON_KEY', import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);
}

export type UserStateBlob = {
  profile: unknown | null;
  savedPlans: unknown[];
  activePlanId: string | null;
  generatedWorkouts: unknown | null;
};

export async function loadUserState(): Promise<UserStateBlob | null> {
  const jwt = await freshJwt();

  const res = await fetch(userStateUrl(), {
    method: 'GET',
    headers: {
      authorization: `Bearer ${jwt}`,
      apikey: anonKey(),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`loadUserState failed (${res.status}): ${text}`);
  }

  const payload = (await res.json()) as { data?: unknown };
  if (!payload || !('data' in payload) || !payload.data) return null;
  return payload.data as UserStateBlob;
}

export async function saveUserState(phone: string, state: UserStateBlob): Promise<void> {
  const jwt = await freshJwt();

  const res = await fetch(userStateUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      authorization: `Bearer ${jwt}`,
      apikey: anonKey(),
    },
    body: JSON.stringify({ phone, state }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`saveUserState failed (${res.status}): ${text}`);
  }
}
