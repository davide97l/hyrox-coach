import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthingTokens,
  clearSupabaseJwt,
  isAuthingTokenExpired,
  loadAuthingTokens,
  loadSupabaseJwt,
  saveAuthingTokens,
  saveSupabaseJwt,
  StoredAuthingTokens,
} from '@/lib/auth/authStorage';
import { 
  sendOTP, 
  sendEmailCode,
  verifyOTP, 
  verifyEmailCode,
  getUserInfo, 
  refreshToken as refreshAuthingToken 
} from '@/lib/authing/authingClient';
import { AuthingUser } from '@/lib/authing/authingTypes';

export type AuthUser = {
  id?: string;
  phone?: string;
  phoneCountryCode?: string;
  username?: string;
  email?: string;
  name?: string;
  avatar?: string;
  raw?: AuthingUser;
};

type AuthContextValue = {
  isLoading: boolean;
  user: AuthUser | null;
  supabaseJwt: string | null;
  authingAccessToken: string | null;

  userId: string | null;
  phone: string | null;
  email: string | null;

  /**
   * Increments only on an explicit user login action (not on app launch).
   * Used to trigger one-time sync behaviors.
   */
  loginSeq: number;

  /**
   * Send OTP to phone number
   */
  sendPhoneOTP: (args: { phone: string; phoneCountryCode?: string }) => Promise<{ success: boolean; message: string }>;

  /**
   * Send OTP to email
   */
  sendEmailOTP: (args: { email: string }) => Promise<{ success: boolean; message: string }>;

  /**
   * Verify OTP and complete authentication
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
   * Legacy method - sends OTP via email (for testing)
   */
  loginWithEmail: (args: { email: string }) => Promise<void>;

  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizePhone(phone: string): string {
  return phone.replace(/\D+/g, '');
}

function normalizePhoneCountryCode(phoneCountryCode: string | undefined): string | null {
  if (!phoneCountryCode) return null;
  const digits = phoneCountryCode.replace(/\D+/g, '');
  if (!digits) return null;
  return `+${digits}`;
}

const SESSION_KEY = 'hyrox-session';
type Session = { 
  userId: string; 
  phone?: string; 
  email?: string;
  phoneCountryCode?: string;
};

function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const rec = parsed as Record<string, unknown>;
    if (typeof rec.userId !== 'string') return null;
    return {
      userId: rec.userId,
      phone: typeof rec.phone === 'string' ? rec.phone : undefined,
      email: typeof rec.email === 'string' ? rec.email : undefined,
      phoneCountryCode: typeof rec.phoneCountryCode === 'string' ? rec.phoneCountryCode : undefined,
    };
  } catch {
    return null;
  }
}

function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [supabaseJwt, setSupabaseJwtState] = useState<string | null>(null);
  const [authingAccessToken, setAuthingAccessTokenState] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [loginSeq, setLoginSeq] = useState(0);

  // On app launch, restore session and tokens
  useEffect(() => {
    const restoreSession = async () => {
      try {
        // Try to restore Authing tokens first
        const authingTokens = loadAuthingTokens();
        if (authingTokens) {
          // Check if token is expired
          if (isAuthingTokenExpired(authingTokens)) {
            // Try to refresh token
            if (authingTokens.accessToken) {
              const refreshResult = await refreshAuthingToken(authingTokens.accessToken);
              if (refreshResult.success && refreshResult.access_token) {
                const newTokens: StoredAuthingTokens = {
                  accessToken: refreshResult.access_token,
                  refreshToken: authingTokens.refreshToken,
                  idToken: authingTokens.idToken,
                  expiresAt: Date.now() + 3600 * 1000, // Default 1 hour
                };
                saveAuthingTokens(newTokens);
                setAuthingAccessTokenState(newTokens.accessToken);

                // Fetch user info
                const userResult = await getUserInfo(newTokens.accessToken);
                if (userResult.success && userResult.data) {
                  const authingUser = userResult.data;
                  setUserId(authingUser.id);
                  setPhone(authingUser.phone);
                  setEmail(authingUser.email || null);
                  setUser({
                    id: authingUser.id,
                    phone: authingUser.phone,
                    phoneCountryCode: authingUser.phoneCountryCode,
                    email: authingUser.email,
                    name: authingUser.name,
                    username: authingUser.username,
                    avatar: authingUser.avatar,
                    raw: authingUser,
                  });
                }
              } else {
                // Refresh failed, clear tokens
                clearAuthingTokens();
              }
            }
          } else {
            // Token is still valid
            setAuthingAccessTokenState(authingTokens.accessToken);

            // Fetch user info
            const userResult = await getUserInfo(authingTokens.accessToken);
            if (userResult.success && userResult.data) {
              const authingUser = userResult.data;
              setUserId(authingUser.id);
              setPhone(authingUser.phone);
              setEmail(authingUser.email || null);
              setUser({
                id: authingUser.id,
                phone: authingUser.phone,
                phoneCountryCode: authingUser.phoneCountryCode,
                email: authingUser.email,
                name: authingUser.name,
                username: authingUser.username,
                avatar: authingUser.avatar,
                raw: authingUser,
              });
            }
          }
        }

        // Restore legacy Supabase JWT if exists
        const sb = loadSupabaseJwt();
        if (sb) {
          setSupabaseJwtState(sb);
        }

        // Restore session info
        const session = loadSession();
        if (session && !authingAccessToken) {
          setUserId(session.userId);
          setPhone(session.phone || null);
          setEmail(session.email || null);
          setUser({ 
            id: session.userId, 
            phone: session.phone, 
            email: session.email,
            phoneCountryCode: session.phoneCountryCode 
          });
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  /**
   * Send OTP to phone number
   */
  const sendPhoneOTP = async ({
    phone,
    phoneCountryCode,
  }: {
    phone: string;
    phoneCountryCode?: string;
  }): Promise<{ success: boolean; message: string }> => {
    const raw = phone.trim();
    const normalizedDigits = normalizePhone(raw);

    let fullPhone: string;
    let finalCountryCode: string;

    if (raw.startsWith('+')) {
      if (!normalizedDigits) throw new Error('Phone number is required.');
      fullPhone = normalizedDigits; // SDK expects just the digits
      finalCountryCode = raw; // Full phone with +
    } else {
      const cc = normalizePhoneCountryCode(phoneCountryCode);
      if (!cc) throw new Error('Country code is required.');
      if (!normalizedDigits) throw new Error('Phone number is required.');
      fullPhone = normalizedDigits; // SDK expects just the digits
      finalCountryCode = cc; // Country code
    }

    try {
      const result = await sendOTP(fullPhone, finalCountryCode);
      return result;
    } catch (error) {
      throw new Error(`Failed to send OTP: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  /**
   * Send OTP to email
   */
  const sendEmailOTP = async ({
    email,
  }: {
    email: string;
  }): Promise<{ success: boolean; message: string }> => {
    const trimmedEmail = email.trim();
    
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      throw new Error('Valid email is required.');
    }

    try {
      // Use dedicated email OTP function
      const result = await sendEmailCode(trimmedEmail);
      return result;
    } catch (error) {
      throw new Error(`Failed to send email OTP: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  /**
   * Verify OTP and complete authentication
   */
  const verifyPhoneOTP = async ({
    phone,
    otp,
    phoneCountryCode,
  }: {
    phone: string;
    otp: string;
    phoneCountryCode?: string;
  }): Promise<void> => {
    const raw = phone.trim();
    const normalizedDigits = normalizePhone(raw);

    let fullPhone: string;
    let finalCountryCode: string;

    if (raw.startsWith('+')) {
      if (!normalizedDigits) throw new Error('Phone number is required.');
      fullPhone = normalizedDigits; // SDK expects just the digits
      finalCountryCode = raw; // Full phone with +
    } else {
      const cc = normalizePhoneCountryCode(phoneCountryCode);
      if (!cc) throw new Error('Country code is required.');
      if (!normalizedDigits) throw new Error('Phone number is required.');
      fullPhone = normalizedDigits; // SDK expects just the digits
      finalCountryCode = cc; // Country code
    }

    if (!otp || otp.trim().length === 0) {
      throw new Error('OTP is required.');
    }

    const verifyResult = await verifyOTP(fullPhone, otp.trim(), finalCountryCode);

    // Extract Authing tokens
    const authingTokens: StoredAuthingTokens = {
      accessToken: verifyResult.access_token,
      refreshToken: verifyResult.user?.refreshToken as string | undefined,
      idToken: verifyResult.id_token,
      expiresAt: Date.now() + 3600 * 1000,
    };

    saveAuthingTokens(authingTokens);
    setAuthingAccessTokenState(authingTokens.accessToken);

    // Fetch user info from Authing
    const userResult = await getUserInfo(authingTokens.accessToken);
    if (!userResult.success || !userResult.data) {
      throw new Error('Failed to fetch user info');
    }

    const authingUser = userResult.data;

    // Exchange Authing token for Supabase session JWT
    const phoneLoginUrl = import.meta.env.VITE_SUPABASE_AUTH_EXCHANGE_URL as string |
      undefined ||
      (() => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
        return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/phone-login`;
      })();

    const exchangeResponse = await fetch(phoneLoginUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      },
      body: JSON.stringify({
        authingAccessToken: authingTokens.accessToken,
        authingUserId: authingUser.id,
        phone: authingUser.phone || undefined,
        email: authingUser.email || undefined,
        phoneCountryCode: finalCountryCode || undefined,
      }),
    });

    if (!exchangeResponse.ok) {
      const errorText = await exchangeResponse.text();
      console.error('[Auth] Token exchange failed:', exchangeResponse.status, errorText);
      throw new Error(`Token exchange failed: ${exchangeResponse.statusText}`);
    }

    interface ExchangeResponse {
      supabaseJwt: string;
      userId: string;
      phone: string;
    }

    const exchangeData = (await exchangeResponse.json()) as ExchangeResponse;

    // Save session with Supabase user_id
    saveSession({
      userId: exchangeData.userId,
      phone: authingUser.phone || undefined,
      email: authingUser.email || undefined,
      phoneCountryCode: finalCountryCode || undefined,
    });

    // Set user state
    setUserId(exchangeData.userId);
    setPhone(authingUser.phone || null);
    setEmail(authingUser.email || null);
    setUser({
      id: authingUser.id,
      phone: authingUser.phone,
      email: authingUser.email,
      phoneCountryCode: finalCountryCode || undefined,
      name: authingUser.name,
      username: authingUser.username,
      avatar: authingUser.avatar,
      raw: authingUser,
    });

    // Save Supabase JWT (will be used in Authorization header for API calls)
    saveSupabaseJwt(exchangeData.supabaseJwt);
    setSupabaseJwtState(exchangeData.supabaseJwt);

    // Signal login for state sync
    setLoginSeq((n) => n + 1);
  };

  /**
   * Verify email OTP and complete authentication
   */
  const verifyEmailOTP = async ({
    email,
    otp,
  }: {
    email: string;
    otp: string;
  }): Promise<void> => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      throw new Error('Valid email is required.');
    }

    if (!otp || otp.trim().length === 0) {
      throw new Error('OTP is required.');
    }

    const verifyResult = await verifyEmailCode(trimmedEmail, otp.trim());

    // Extract Authing tokens
    const authingTokens: StoredAuthingTokens = {
      accessToken: verifyResult.access_token,
      refreshToken: verifyResult.user?.refreshToken as string | undefined,
      idToken: verifyResult.id_token,
      expiresAt: Date.now() + 3600 * 1000,
    };

    saveAuthingTokens(authingTokens);
    setAuthingAccessTokenState(authingTokens.accessToken);

    // Fetch user info from Authing
    const userResult = await getUserInfo(authingTokens.accessToken);
    if (!userResult.success || !userResult.data) {
      throw new Error('Failed to fetch user info');
    }

    const authingUser = userResult.data;

    // Exchange Authing token for Supabase session JWT
    const phoneLoginUrl = import.meta.env.VITE_SUPABASE_AUTH_EXCHANGE_URL as string |
      undefined ||
      (() => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
        return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/phone-login`;
      })();

    const exchangeResponse = await fetch(phoneLoginUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      },
      body: JSON.stringify({
        authingAccessToken: authingTokens.accessToken,
        authingUserId: authingUser.id,
        phone: authingUser.phone || undefined,
        email: authingUser.email || undefined,
        phoneCountryCode: undefined,
      }),
    });

    if (!exchangeResponse.ok) {
      const errorText = await exchangeResponse.text();
      console.error('[Auth] Token exchange failed:', exchangeResponse.status, errorText);
      throw new Error(`Token exchange failed: ${exchangeResponse.statusText}`);
    }

    interface ExchangeResponse {
      supabaseJwt: string;
      userId: string;
      phone: string;
    }

    const exchangeData = (await exchangeResponse.json()) as ExchangeResponse;

    // Save session with Supabase user_id
    saveSession({
      userId: exchangeData.userId,
      phone: authingUser.phone || undefined,
      email: authingUser.email || undefined,
      phoneCountryCode: undefined,
    });

    // Set user state
    setUserId(exchangeData.userId);
    setPhone(authingUser.phone || null);
    setEmail(authingUser.email || null);
    setUser({
      id: authingUser.id,
      phone: authingUser.phone,
      email: authingUser.email,
      phoneCountryCode: undefined,
      name: authingUser.name,
      username: authingUser.username,
      avatar: authingUser.avatar,
      raw: authingUser,
    });

    // Save Supabase JWT (will be used in Authorization header for API calls)
    saveSupabaseJwt(exchangeData.supabaseJwt);
    setSupabaseJwtState(exchangeData.supabaseJwt);

    // Signal login for state sync
    setLoginSeq((n) => n + 1);
  };

  /**
   * Legacy method for backward compatibility
   * Combines send OTP + verify OTP in one call (for Supabase compatibility)
   */
  const loginWithPhone = async ({
    phone,
    phoneCountryCode,
  }: {
    phone: string;
    phoneCountryCode?: string;
  }): Promise<void> => {
    // For now, just send the OTP
    // The UI should handle the OTP verification step
    await sendPhoneOTP({ phone, phoneCountryCode });
  };

  const loginWithEmail = async ({
    email,
  }: {
    email: string;
  }): Promise<void> => {
    // Send the OTP to email
    // The UI should handle the OTP verification step
    await sendEmailOTP({ email });
  };

  const logout = () => {
    clearSupabaseJwt();
    setSupabaseJwtState(null);
    clearAuthingTokens();
    setAuthingAccessTokenState(null);
    clearSession();
    setUserId(null);
    setPhone(null);
    setEmail(null);
    setUser(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      user,
      supabaseJwt,
      authingAccessToken,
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
    [isLoading, user, supabaseJwt, authingAccessToken, userId, phone, email, loginSeq]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
