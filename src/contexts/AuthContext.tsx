import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { Session, User } from '@supabase/supabase-js';
import { isAdminAccount } from '@/config/adminAccounts';

export type AuthUser = {
  id?: string;
  phone?: string;
  phoneCountryCode?: string;
  username?: string;
  email?: string;
  name?: string;
  avatar?: string;
};

type AuthContextValue = {
  isLoading: boolean;
  user: AuthUser | null;
  /** Supabase access_token — used as Bearer token for Edge Function calls */
  supabaseJwt: string | null;

  userId: string | null;
  phone: string | null;
  email: string | null;
  authReady: boolean;
  isAdmin: boolean;

  /**
   * Increments only on an explicit user login action (not on app launch).
   * Used to trigger one-time sync behaviors.
   */
  loginSeq: number;

  /**
   * Send phone OTP via Supabase Auth (triggers Send SMS Hook → Aliyun)
   */
  sendPhoneOTP: (args: { phone: string; phoneCountryCode?: string }) => Promise<{ success: boolean; message: string }>;

  /**
   * Send email OTP via Supabase Auth
   */
  sendEmailOTP: (args: { email: string; locale?: 'en' | 'zh' }) => Promise<{ success: boolean; message: string }>;

  /**
   * Verify phone OTP and complete authentication
   */
  verifyPhoneOTP: (args: { phone: string; otp: string; phoneCountryCode?: string }) => Promise<void>;

  /**
   * Verify email OTP and complete authentication
   */
  verifyEmailOTP: (args: { email: string; otp: string }) => Promise<void>;

  /**
   * Legacy method - sends OTP via phone number (for backward compatibility)
   */
  loginWithPhone: (args: { phone: string; phoneCountryCode?: string }) => Promise<void>;

  /**
   * Legacy method - sends OTP via email
   */
  loginWithEmail: (args: { email: string; locale?: 'en' | 'zh' }) => Promise<void>;

  logout: () => void;

  /**
   * Permanently delete the current user's account from Supabase.
   * Works for both normal and demo accounts.
   */
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// ---------- demo bypass ----------
// Digits-only versions loaded at module init so they never change at runtime.
const DEMO_PHONE_DIGITS = ((import.meta.env.VITE_DEMO_PHONE as string | undefined) ?? '').replace(/\D+/g, '');
const DEMO_OTP = ((import.meta.env.VITE_DEMO_OTP as string | undefined) ?? '').trim();
const DEMO_AUTH_STORAGE_KEY = 'hyrox-demo-auth-user';

function isDemoPhone(e164OrDigits: string): boolean {
  if (!DEMO_PHONE_DIGITS) return false;
  return e164OrDigits.replace(/\D+/g, '') === DEMO_PHONE_DIGITS;
}

function buildDemoUser(): AuthUser | null {
  if (!DEMO_PHONE_DIGITS) return null;
  return { id: 'demo-user', phone: `+${DEMO_PHONE_DIGITS}` };
}

function loadStoredDemoUser(): AuthUser | null {
  if (!DEMO_PHONE_DIGITS) return null;

  try {
    const raw = localStorage.getItem(DEMO_AUTH_STORAGE_KEY);
    if (!raw) {
      if (localStorage.getItem('hyrox-last-user-id') === 'demo-user' && localStorage.getItem('hyrox-profile')) {
        const demoUser = buildDemoUser();
        if (demoUser) storeDemoUser(demoUser);
        return demoUser;
      }

      return null;
    }

    const stored = JSON.parse(raw) as { phone?: unknown } | null;
    if (typeof stored?.phone !== 'string' || !isDemoPhone(stored.phone)) {
      localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
      return null;
    }

    return buildDemoUser();
  } catch {
    localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
    return null;
  }
}

function storeDemoUser(user: AuthUser) {
  localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify({ phone: user.phone }));
}

function clearStoredDemoUser() {
  localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
}

// ---------- helpers ----------

function toE164(nationalDigits: string, dialCode?: string): string {
  const digits = nationalDigits.replace(/\D+/g, '');
  if (!digits) throw new Error('Phone number is required.');
  const cc = dialCode?.replace(/\D+/g, '');
  if (!cc) throw new Error('Country code is required.');
  return `+${cc}${digits}`;
}

function normalizeEmail(rawEmail: string): string {
  const trimmed = rawEmail.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) throw new Error('Valid email is required.');
  return trimmed;
}

function mapSupabaseUser(user: User): AuthUser {
  return {
    id: user.id,
    phone: user.phone ?? undefined,
    email: user.email ?? undefined,
  };
}

// ---------- Provider ----------

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // If the user has cached local data they were previously logged in.
  // Skip the loading gate so the app renders instantly; session resolves in background.
  const [isLoading, setIsLoading] = useState(() => !localStorage.getItem('hyrox-profile'));
  // Synthetic user set when demo credentials are used (no real Supabase session).
  const [demoUser, setDemoUser] = useState<AuthUser | null>(() => loadStoredDemoUser());
  const [authReady, setAuthReady] = useState(() => Boolean(demoUser));
  const [session, setSession] = useState<Session | null>(null);
  const [loginSeq, setLoginSeq] = useState(0);

  // Set to true immediately before the user calls verifyPhoneOTP / verifyEmailOTP.
  // Lets us distinguish a real user sign-in from a background TOKEN_REFRESHED
  // that also fires SIGNED_IN — which would otherwise trigger a spurious DB pull
  // and show a loading screen on every cold start after the first hour.
  const pendingLoginRef = React.useRef(false);

  // Derived state — demo user takes precedence over a real Supabase session.
  const user: AuthUser | null = demoUser ?? (session?.user ? mapSupabaseUser(session.user) : null);
  const supabaseJwt = demoUser ? null : (session?.access_token ?? null);
  const userId = demoUser?.id ?? session?.user?.id ?? null;
  const phone = demoUser?.phone ?? session?.user?.phone ?? null;
  const email = demoUser?.email ?? session?.user?.email ?? null;
  const isAdmin = isAdminAccount({ email, phone });

  // Bootstrap: restore persisted session & listen for auth changes.
  // Uses onAuthStateChange exclusively (Supabase recommended pattern):
  //   INITIAL_SESSION → session restored from storage on app launch (no loginSeq bump)
  //   SIGNED_IN       → user explicitly authenticated (bump loginSeq to trigger cloud pull)
  useEffect(() => {
    let mounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, s) => {
        if (!mounted) return;
        setSession(s);
        if (s) {
          clearStoredDemoUser();
          setDemoUser(null);
        }
        setAuthReady(true);
        // Always clear the loading gate on any auth event.
        setIsLoading(false);
        // Only bump loginSeq when the user explicitly completed OTP verification,
        // NOT on token refresh (which also fires SIGNED_IN after TOKEN_REFRESHED).
        if (_event === 'SIGNED_IN' && pendingLoginRef.current) {
          pendingLoginRef.current = false;
          setLoginSeq((n) => n + 1);
        }
      },
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ---------- OTP methods ----------

  const sendPhoneOTP = async ({
    phone: rawPhone,
    phoneCountryCode,
  }: {
    phone: string;
    phoneCountryCode?: string;
  }): Promise<{ success: boolean; message: string }> => {
    const e164 = toE164(rawPhone, phoneCountryCode);
    // Demo bypass: skip Supabase OTP dispatch for the review account.
    if (DEMO_PHONE_DIGITS && isDemoPhone(e164)) {
      return { success: true, message: 'OTP sent successfully' };
    }
    const { error } = await supabase.auth.signInWithOtp({ phone: e164 });
    if (error) throw error;
    return { success: true, message: 'OTP sent successfully' };
  };

  const sendEmailOTP = async ({
    email: rawEmail,
    locale = 'en',
  }: {
    email: string;
    locale?: 'en' | 'zh';
  }): Promise<{ success: boolean; message: string }> => {
    const normalizedEmail = normalizeEmail(rawEmail);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: true,
        data: {
          locale,
        },
      },
    });
    if (error) throw error;
    return { success: true, message: 'OTP sent successfully' };
  };

  const verifyPhoneOTP = async ({
    phone: rawPhone,
    otp,
    phoneCountryCode,
  }: {
    phone: string;
    otp: string;
    phoneCountryCode?: string;
  }): Promise<void> => {
    if (!otp || otp.trim().length === 0) throw new Error('OTP is required.');

    const e164 = toE164(rawPhone, phoneCountryCode);

    // Demo bypass: accept the magic OTP without hitting Supabase.
    if (DEMO_PHONE_DIGITS && DEMO_OTP && isDemoPhone(e164) && otp.trim() === DEMO_OTP) {
      const nextDemoUser = buildDemoUser();
      if (!nextDemoUser) throw new Error('Demo user is not configured.');

      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      setSession(null);
      setDemoUser(nextDemoUser);
      storeDemoUser(nextDemoUser);
      setAuthReady(true);
      setIsLoading(false);
      setLoginSeq((n) => n + 1);
      return;
    }

    pendingLoginRef.current = true;
    const { error } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp.trim(),
      type: 'sms',
    });
    if (error) {
      pendingLoginRef.current = false;
      throw error;
    }
    // Session is set automatically via onAuthStateChange → SIGNED_IN
  };

  const verifyEmailOTP = async ({
    email: rawEmail,
    otp,
  }: {
    email: string;
    otp: string;
  }): Promise<void> => {
    const normalizedEmail = normalizeEmail(rawEmail);
    if (!otp || otp.trim().length === 0) throw new Error('OTP is required.');

    pendingLoginRef.current = true;
    const { error } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: otp.trim(),
      type: 'email',
    });
    if (error) {
      pendingLoginRef.current = false;
      throw error;
    }
  };

  // Legacy wrappers
  const loginWithPhone = async (args: { phone: string; phoneCountryCode?: string }) => {
    await sendPhoneOTP(args);
  };
  const loginWithEmail = async (args: { email: string; locale?: 'en' | 'zh' }) => {
    await sendEmailOTP(args);
  };

  const logout = async () => {
    clearStoredDemoUser();
    setDemoUser(null);
    await supabase.auth.signOut();
    // Session cleared automatically via onAuthStateChange → SIGNED_OUT
  };

  const deleteAccount = async () => {
    if (!session?.access_token && !demoUser?.phone) throw new Error('Not authenticated');

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    const fnUrl = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/delete-account`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${session?.access_token ?? supabaseAnonKey}`,
    };

    const payload = demoUser?.phone ? { demoPhone: demoUser.phone } : {};

    const res = await fetch(fnUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
    }

    // Clear all local auth state immediately — server-side user is already gone.
    clearStoredDemoUser();
    setDemoUser(null);
    setSession(null);
    await supabase.auth.signOut({ scope: 'local' });
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      user,
      supabaseJwt,
      userId,
      phone,
      email,
      authReady,
      isAdmin,
      loginSeq,
      sendPhoneOTP,
      sendEmailOTP,
      verifyPhoneOTP,
      verifyEmailOTP,
      loginWithPhone,
      loginWithEmail,
      logout,
      deleteAccount,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isLoading, session, loginSeq, demoUser, authReady, isAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
