const SUPABASE_JWT_KEY = 'hyrox-supabase-jwt';

export function loadSupabaseJwt(): string | null {
  return localStorage.getItem(SUPABASE_JWT_KEY);
}

export function saveSupabaseJwt(token: string): void {
  localStorage.setItem(SUPABASE_JWT_KEY, token);
}

export function clearSupabaseJwt(): void {
  localStorage.removeItem(SUPABASE_JWT_KEY);
}
