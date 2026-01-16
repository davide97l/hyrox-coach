/**
 * Authing.cn Client Service
 * Uses official authing-js-sdk for phone authentication via OTP
 */

import { AuthenticationClient } from 'authing-js-sdk';
import { EmailScene } from 'authing-js-sdk/build/main/types/graphql.v2';
import { GetUserInfoResponse, AuthingUser } from './authingTypes';

let authClient: AuthenticationClient | null = null;

function getConfig() {
  const appId = import.meta.env.VITE_AUTHING_APP_ID;
  const appHost = import.meta.env.VITE_AUTHING_APP_HOST;

  if (!appId || !appHost) {
    throw new Error('Missing Authing.cn environment variables: VITE_AUTHING_APP_ID, VITE_AUTHING_APP_HOST');
  }

  return { appId, appHost };
}

function getAuthClient(): AuthenticationClient {
  if (!authClient) {
    const config = getConfig();
    authClient = new AuthenticationClient({
      appId: config.appId,
      appHost: config.appHost,
    });
  }
  return authClient;
}

/**
 * Extract meaningful error message from various error types
 */
function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  
  if (typeof error === 'string') {
    return error;
  }
  
  if (typeof error === 'object' && error !== null) {
    const errObj = error as Record<string, unknown>;
    
    // Authing SDK specific error handling
    // Check for error code which is a better indicator
    if (errObj.code) {
      const code = errObj.code;
      const message = errObj.message || errObj.error_description || errObj.msg;
      if (message) {
        return `[${code}] ${message}`;
      }
      return `Error code: ${code}`;
    }
    
    // Try common error message properties
    if (errObj.message && typeof errObj.message === 'string') {
      return errObj.message;
    }
    if (errObj.error_description && typeof errObj.error_description === 'string') {
      return errObj.error_description;
    }
    if (errObj.description && typeof errObj.description === 'string') {
      return errObj.description;
    }
    if (errObj.msg && typeof errObj.msg === 'string') {
      return errObj.msg;
    }
    if (errObj.error && typeof errObj.error === 'string') {
      return errObj.error;
    }
    
    // Try to get error from data property (common in SDK responses)
    if (errObj.data) {
      return extractErrorMessage(errObj.data);
    }
    
    // Last resort: stringify
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
  
  return String(error);
}

/**
 * Send OTP (One-Time Password) to phone number
 * Authing will generate a 6-digit code and send it via SMS
 * 
 * @param phone - Phone number (just digits, e.g., "18800000000")
 * @param phoneCountryCode - International country code (e.g., "+86", "+1")
 */
export async function sendOTP(phone: string, phoneCountryCode?: string): Promise<{ success: boolean; message: string }> {
  try {
    const client = getAuthClient();
    
    const cc = phoneCountryCode || '+86';
    
    // Use SDK's sendSmsCode method
    // The SDK expects: sendSmsCode(phone, phoneCountryCode?)
    // where phone is just digits and phoneCountryCode is with the + sign
    await client.sendSmsCode(phone, cc);

    return {
      success: true,
      message: 'OTP sent successfully',
    };
  } catch (error) {
    const errorMessage = extractErrorMessage(error);
    console.error('Error sending OTP:', {
      error,
      errorMessage,
      errorType: typeof error,
      errorKeys: typeof error === 'object' ? Object.keys(error || {}) : [],
    });
    throw new Error(`Failed to send OTP: ${errorMessage}`);
  }
}

/**
 * Send OTP (One-Time Password) to email
 * Authing will generate a 6-digit code and send it via email
 * 
 * @param email - Email address
 */
export async function sendEmailCode(email: string): Promise<{ success: boolean; message: string }> {
  try {
    const client = getAuthClient();
    
    // Use SDK's sendEmail method for email OTP
    // EmailScene.VerifyCode is for sending verification codes
    await client.sendEmail(email, EmailScene.VerifyCode);
    return {
      success: true,
      message: 'Email OTP sent successfully',
    };
  } catch (error) {
    const errorMessage = extractErrorMessage(error);
    console.error('Error sending email OTP:', {
      error,
      errorMessage,
      errorType: typeof error,
      errorKeys: typeof error === 'object' ? Object.keys(error || {}) : [],
    });
    throw new Error(`Failed to send email OTP: ${errorMessage}`);
  }
}

/**
 * Verify OTP and authenticate user
 * Returns user token on successful verification (auto-creates account if phone not registered)
 *
 * @param phone - Phone number (just digits, e.g., "18800000000")
 * @param code - 6-digit OTP code
 * @param phoneCountryCode - International country code (e.g., "+86", "+1")
 */
export async function verifyOTP(
  phone: string,
  code: string,
  phoneCountryCode?: string
): Promise<{ access_token: string; id_token: string; user: Record<string, unknown> }> {
  try {
    const client = getAuthClient();

    // The SDK expects phone number without country code and country code separately
    // or full number with country code. Let's use the separated format.
    // Use SDK's loginByPhoneCode method
    // This authenticates the user and returns user info + tokens
    // If phone not registered, auto-creates new account
    const user = await client.loginByPhoneCode(phone, code, {
      phoneCountryCode: phoneCountryCode || '+86',
    });

    return {
      access_token: user?.token || '',
      id_token: user?.token || '',
      user: user as unknown as Record<string, unknown>,
    };
  } catch (error) {
    const errorMessage = extractErrorMessage(error);
    console.error('Error verifying OTP:', {
      error,
      errorMessage,
      errorType: typeof error,
      errorKeys: typeof error === 'object' ? Object.keys(error || {}) : [],
    });
    throw new Error(`Failed to verify OTP: ${errorMessage}`);
  }
}

/**
 * Verify email OTP and authenticate user
 * Returns user token on successful verification (auto-creates account if email not registered)
 *
 * @param email - Email address
 * @param code - 6-digit OTP code
 */
export async function verifyEmailCode(
  email: string,
  code: string
): Promise<{ access_token: string; id_token: string; user: Record<string, unknown> }> {
  try {
    const client = getAuthClient();

    // Use SDK's loginByEmailCode method
    // This authenticates the user and returns user info + tokens
    const user = await client.loginByEmailCode(email, code);

    return {
      access_token: user?.token || '',
      id_token: user?.token || '',
      user: user as unknown as Record<string, unknown>,
    };
  } catch (error) {
    const errorMessage = extractErrorMessage(error);
    console.error('Error verifying email OTP:', {
      error,
      errorMessage,
      errorType: typeof error,
      errorKeys: typeof error === 'object' ? Object.keys(error || {}) : [],
    });
    throw new Error(`Failed to verify email OTP: ${errorMessage}`);
  }
}

/**
 * Get current user info using access token
 * @param accessToken - User's access token
 */
export async function getUserInfo(accessToken: string): Promise<GetUserInfoResponse> {
  try {
    const config = getConfig();
    const client = new AuthenticationClient({
      appId: config.appId,
      appHost: config.appHost,
      token: accessToken,
    });

    const user = await client.getCurrentUser();

    const authingUser: AuthingUser = {
      id: user.id,
      phone: user.phone || '',
      name: user.name,
      username: user.preferredUsername,
      email: user.email,
      avatar: user.photo,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
    
    return { 
      success: true, 
      data: authingUser,
      message: 'User info retrieved successfully',
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[authingClient] Error getting user info:', errorMessage, error);
    return {
      success: false,
      error: errorMessage,
      message: 'Failed to fetch user info',
    };
  }
}

/**
 * Refresh access token using refresh token
 * @param token - User's current token or refresh token
 */
export async function refreshToken(token: string): Promise<{ success: boolean; access_token?: string; message: string }> {
  try {
    const config = getConfig();
    const client = new AuthenticationClient({
      appId: config.appId,
      appHost: config.appHost,
      token,
    });

    const result = await client.refreshToken();

    return {
      success: true,
      access_token: result.token || '',
      message: 'Token refreshed successfully',
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Error refreshing token:', errorMessage);
    return {
      success: false,
      message: `Token refresh failed: ${errorMessage}`,
    };
  }
}

/**
 * Logout user
 * @param accessToken - User's access token
 */
export async function logout(accessToken: string): Promise<{ success: boolean; message: string }> {
  try {
    const config = getConfig();
    const client = new AuthenticationClient({
      appId: config.appId,
      appHost: config.appHost,
      token: accessToken,
    });

    await client.logout();

    return {
      success: true,
      message: 'Logged out successfully',
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Error logging out:', errorMessage);
    return {
      success: false,
      message: `Logout failed: ${errorMessage}`,
    };
  }
}
