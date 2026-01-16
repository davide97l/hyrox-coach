const SUPABASE_JWT_KEY = 'hyrox-supabase-jwt';
const AUTHING_ACCESS_TOKEN_KEY = 'hyrox-authing-access-token';
const AUTHING_REFRESH_TOKEN_KEY = 'hyrox-authing-refresh-token';
const AUTHING_ID_TOKEN_KEY = 'hyrox-authing-id-token';
const AUTHING_TOKEN_EXPIRES_KEY = 'hyrox-authing-token-expires';

// ========== Supabase JWT (Legacy) ==========

export function loadSupabaseJwt(): string | null {
  return localStorage.getItem(SUPABASE_JWT_KEY);
}

export function saveSupabaseJwt(token: string): void {
  localStorage.setItem(SUPABASE_JWT_KEY, token);
}

export function clearSupabaseJwt(): void {
  localStorage.removeItem(SUPABASE_JWT_KEY);
}

// ========== Authing Tokens ==========

export interface StoredAuthingTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt?: number; // timestamp when token expires
}

export function loadAuthingTokens(): StoredAuthingTokens | null {
  const accessToken = localStorage.getItem(AUTHING_ACCESS_TOKEN_KEY);
  if (!accessToken) return null;

  return {
    accessToken,
    refreshToken: localStorage.getItem(AUTHING_REFRESH_TOKEN_KEY) || undefined,
    idToken: localStorage.getItem(AUTHING_ID_TOKEN_KEY) || undefined,
    expiresAt: localStorage.getItem(AUTHING_TOKEN_EXPIRES_KEY)
      ? parseInt(localStorage.getItem(AUTHING_TOKEN_EXPIRES_KEY)!)
      : undefined,
  };
}

export function saveAuthingTokens(tokens: StoredAuthingTokens): void {
  localStorage.setItem(AUTHING_ACCESS_TOKEN_KEY, tokens.accessToken);

  if (tokens.refreshToken) {
    localStorage.setItem(AUTHING_REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  if (tokens.idToken) {
    localStorage.setItem(AUTHING_ID_TOKEN_KEY, tokens.idToken);
  }

  if (tokens.expiresAt) {
    localStorage.setItem(AUTHING_TOKEN_EXPIRES_KEY, tokens.expiresAt.toString());
  }
}

export function clearAuthingTokens(): void {
  localStorage.removeItem(AUTHING_ACCESS_TOKEN_KEY);
  localStorage.removeItem(AUTHING_REFRESH_TOKEN_KEY);
  localStorage.removeItem(AUTHING_ID_TOKEN_KEY);
  localStorage.removeItem(AUTHING_TOKEN_EXPIRES_KEY);
}

export function isAuthingTokenExpired(tokens: StoredAuthingTokens): boolean {
  if (!tokens.expiresAt) return false;
  return Date.now() >= tokens.expiresAt;
}
