import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { Session, User } from '@supabase/supabase-js';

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
  sendEmailOTP: (args: { email: string }) => Promise<{ success: boolean; message: string }>;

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
  loginWithEmail: (args: { email: string }) => Promise<void>;

  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// ---------- helpers ----------

function toE164(nationalDigits: string, dialCode?: string): string {
  const digits = nationalDigits.replace(/\D+/g, '');
  if (!digits) throw new Error('Phone number is required.');
  const cc = dialCode?.replace(/\D+/g, '');
  if (!cc) throw new Error('Country code is required.');
  return `+${cc}${digits}`;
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
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [loginSeq, setLoginSeq] = useState(0);

  // Derived state
  const user: AuthUser | null = session?.user ? mapSupabaseUser(session.user) : null;
  const supabaseJwt = session?.access_token ?? null;
  const userId = session?.user?.id ?? null;
  const phone = session?.user?.phone ?? null;
  const email = session?.user?.email ?? null;

  // Bootstrap: restore persisted session & listen for auth changes
  useEffect(() => {
    let mounted = true;

    // 1. Get existing session from storage
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (mounted) {
        setSession(s);
        setIsLoading(false);
      }
    });

    // 2. Listen for future auth events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, s) => {
        if (mounted) {
          setSession(s);
          if (_event === 'SIGNED_IN') {
            setLoginSeq((n) => n + 1);
          }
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
    const { error } = await supabase.auth.signInWithOtp({ phone: e164 });
    if (error) throw error;
    return { success: true, message: 'OTP sent successfully' };
  };

  const sendEmailOTP = async ({
    email: rawEmail,
  }: {
    email: string;
  }): Promise<{ success: boolean; message: string }> => {
    const trimmed = rawEmail.trim();
    if (!trimmed || !trimmed.includes('@')) throw new Error('Valid email is required.');
    const { error } = await supabase.auth.signInWithOtp({ email: trimmed });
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
    const { error } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp.trim(),
      type: 'sms',
    });
    if (error) throw error;
    // Session is set automatically via onAuthStateChange → SIGNED_IN
  };

  const verifyEmailOTP = async ({
    email: rawEmail,
    otp,
  }: {
    email: string;
    otp: string;
  }): Promise<void> => {
    const trimmed = rawEmail.trim();
    if (!trimmed || !trimmed.includes('@')) throw new Error('Valid email is required.');
    if (!otp || otp.trim().length === 0) throw new Error('OTP is required.');

    const { error } = await supabase.auth.verifyOtp({
      email: trimmed,
      token: otp.trim(),
      type: 'email',
    });
    if (error) throw error;
  };

  // Legacy wrappers
  const loginWithPhone = async (args: { phone: string; phoneCountryCode?: string }) => {
    await sendPhoneOTP(args);
  };
  const loginWithEmail = async (args: { email: string }) => {
    await sendEmailOTP(args);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    // Session cleared automatically via onAuthStateChange → SIGNED_OUT
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      user,
      supabaseJwt,
      userId,
      phone,
      email,
      loginSeq,
      sendPhoneOTP,
      sendEmailOTP,
      verifyPhoneOTP,
      verifyEmailOTP,
      loginWithPhone,
      loginWithEmail,
      logout,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isLoading, session, loginSeq],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
