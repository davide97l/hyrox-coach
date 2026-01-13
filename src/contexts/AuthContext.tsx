import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearSupabaseJwt,
  loadSupabaseJwt,
  saveSupabaseJwt,
} from '@/lib/auth/authStorage';

export type AuthUser = {
  id?: string;
  phone?: string;
  username?: string;
  email?: string;
  raw?: unknown;
};

type AuthContextValue = {
  isLoading: boolean;
  user: AuthUser | null;
  supabaseJwt: string | null;

  userId: string | null;
  phone: string | null;

  /**
   * Increments only on an explicit user login action (not on app launch).
   * Used to trigger one-time sync behaviors.
   */
  loginSeq: number;

  loginWithPhone: (args: { phone: string; phoneCountryCode?: string }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function supabaseExchangeUrl(): string {
  const override = import.meta.env.VITE_SUPABASE_AUTH_EXCHANGE_URL as string | undefined;
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  if (override) return override;
  if (!base) throw new Error('Missing env var: VITE_SUPABASE_URL');
  return `${base.replace(/\/$/, '')}/functions/v1/phone-login`;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D+/g, '');
}

function normalizePhoneCountryCode(phoneCountryCode: string | undefined): string | null {
  if (!phoneCountryCode) return null;
  const digits = phoneCountryCode.replace(/\D+/g, '');
  if (!digits) return null;
  return `+${digits}`;
}

const SIM_SESSION_KEY = 'hyrox-sim-session';
type SimSession = { userId: string; phone: string };

function loadSimSession(): SimSession | null {
  const raw = localStorage.getItem(SIM_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const rec = parsed as Record<string, unknown>;
    if (typeof rec.userId !== 'string' || typeof rec.phone !== 'string') return null;
    return { userId: rec.userId, phone: rec.phone };
  } catch {
    return null;
  }
}

function saveSimSession(session: SimSession) {
  localStorage.setItem(SIM_SESSION_KEY, JSON.stringify(session));
}

function clearSimSession() {
  localStorage.removeItem(SIM_SESSION_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [supabaseJwt, setSupabaseJwtState] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [loginSeq, setLoginSeq] = useState(0);

  useEffect(() => {
    const sb = loadSupabaseJwt();
    const sim = loadSimSession();

    setSupabaseJwtState(sb);

    if (sim) {
      setUserId(sim.userId);
      setPhone(sim.phone);
      setUser({ id: sim.userId, phone: sim.phone, raw: null });
    }

    setIsLoading(false);
  }, []);

  const loginWithPhone = async ({ phone, phoneCountryCode }: { phone: string; phoneCountryCode?: string }) => {
    const raw = phone.trim();
    const normalizedDigits = normalizePhone(raw);

    let fullPhone: string;
    if (raw.startsWith('+')) {
      if (!normalizedDigits) throw new Error('Phone number is required.');
      fullPhone = `+${normalizedDigits}`;
    } else {
      const cc = normalizePhoneCountryCode(phoneCountryCode);
      if (!cc) throw new Error('Country code is required.');
      if (!normalizedDigits) throw new Error('Phone number is required.');
      fullPhone = `${cc}${normalizedDigits}`;
    }

    const res = await fetch(supabaseExchangeUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: fullPhone }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Phone login failed (${res.status}): ${text}`);
    }

    const data = (await res.json()) as { supabaseJwt?: string; userId?: string; phone?: string };
    if (!data.supabaseJwt || !data.userId || !data.phone) {
      throw new Error('Phone login response missing supabaseJwt/userId/phone');
    }

    saveSupabaseJwt(data.supabaseJwt);
    setSupabaseJwtState(data.supabaseJwt);
    saveSimSession({ userId: data.userId, phone: data.phone });
    setUserId(data.userId);
    setPhone(data.phone);
    setUser({ id: data.userId, phone: data.phone, raw: null });

    // Signal an explicit login action.
    setLoginSeq((n) => n + 1);
  };

  const logout = () => {
    clearSupabaseJwt();
    setSupabaseJwtState(null);
    clearSimSession();
    setUserId(null);
    setPhone(null);
    setUser(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      user,
      supabaseJwt,

      userId,
      phone,
      loginSeq,
      loginWithPhone,
      logout,
    }),
    [isLoading, user, supabaseJwt, userId, phone, loginSeq]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
