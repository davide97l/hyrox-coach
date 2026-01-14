import { loadSupabaseJwt } from '@/lib/auth/authStorage';
import { isOnline } from '@/lib/network';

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

function sessionToken(): string {
  const token = loadSupabaseJwt();
  if (!token) throw new Error('Not logged in (missing session token)');
  return token;
}

export type UserStateBlob = {
  profile: unknown | null;
  savedPlans: unknown[];
  activePlanId: string | null;
  generatedWorkouts: unknown | null;
};

export async function loadUserState(userId: string): Promise<UserStateBlob | null> {
  if (!isOnline()) return null;

  const res = await fetch(`${userStateUrl()}?userId=${encodeURIComponent(userId)}`, {
    method: 'GET',
    headers: {
      apikey: anonKey(),
      Authorization: `Bearer ${sessionToken()}`,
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

export async function saveUserState(userId: string, phone: string, state: UserStateBlob): Promise<void> {
  if (!isOnline()) return;

  const res = await fetch(userStateUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey(),
      Authorization: `Bearer ${sessionToken()}`,
    },
    body: JSON.stringify({ userId, phone, state }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`saveUserState failed (${res.status}): ${text}`);
  }
}
