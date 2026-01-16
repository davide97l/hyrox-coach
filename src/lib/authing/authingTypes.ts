/**
 * Authing.cn API Type Definitions
 */

export interface AuthingConfig {
  appId: string;
  secret: string;
  appHost: string;
  redirectUri: string;
}

export interface SendOTPRequest {
  phone: string;
  phoneCountryCode?: string;
}

export interface SendOTPResponse {
  success: boolean;
  message: string;
  sessionId?: string;
}

export interface VerifyOTPRequest {
  phone: string;
  otp: string;
  phoneCountryCode?: string;
  sessionId?: string;
}

export interface VerifyOTPResponse {
  success: boolean;
  data?: {
    accessToken: string;
    idToken?: string;
    refreshToken?: string;
    expiresIn: number;
    tokenType: string;
  };
  message?: string;
  error?: string;
}

export interface AuthingUser {
  id: string;
  phone: string;
  phoneCountryCode?: string;
  name?: string;
  username?: string;
  email?: string;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthingTokenData {
  accessToken: string;
  idToken?: string;
  refreshToken?: string;
  expiresIn: number;
  tokenType: string;
  phone: string;
  phoneCountryCode?: string;
}

export interface GetUserInfoResponse {
  success: boolean;
  data?: AuthingUser;
  message?: string;
  error?: string;
}
