# Authing.cn Phone Authentication Integration

## Overview

HyXpert uses **Authing.cn** for phone-based authentication with OTP (One-Time Password) flow. This provides a secure, scalable authentication system for the application.

## Architecture

### Authentication Flow

```
User → Phone Number
    ↓
[Step 1: Phone Entry]
- User enters phone number
- Validate phone number format
    ↓
[Send OTP]
- Call Authing.cn sendSmsCode API
- SMS sent to user's phone
    ↓
[Step 2: OTP Verification]
- User enters 6-digit OTP
- User can resend (60s countdown)
- User can go back to phone entry
    ↓
[Verify OTP]
- Call Authing.cn /oidc/token endpoint
- Exchange OTP for access token
    ↓
[Get User Info]
- Fetch user profile from Authing
- Save tokens to localStorage
- Update app state
    ↓
[Authenticated]
- Redirect to app
- User can access all features
```

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Authing.cn Configuration
VITE_AUTHING_APP_ID=YOUR_APP_ID
VITE_AUTHING_SECRET=YOUR_APP_SECRET
VITE_AUTHING_APP_HOST=https://<tenant>.authing.cn
VITE_AUTHING_REDIRECT_URI=YOUR_REDIRECT_URI
```

**Get these from:** https://authing.cn/console

## File Structure

```
src/
├── lib/
│   └── authing/
│       ├── authingClient.ts      # Main Authing API client
│       └── authingTypes.ts       # TypeScript type definitions
├── contexts/
│   └── AuthContext.tsx           # Auth state management (updated)
├── components/
│   └── AuthView.tsx              # Login UI with OTP flow (updated)
└── lib/auth/
    └── authStorage.ts            # Token storage utilities (updated)
```

## Core Components

### 1. authingClient.ts

**Location:** `src/lib/authing/authingClient.ts`

Provides functions to interact with Authing.cn API:

```typescript
// Send OTP to phone
export async function sendOTP(request: SendOTPRequest): Promise<SendOTPResponse>

// Verify OTP and get tokens
export async function verifyOTP(request: VerifyOTPRequest): Promise<VerifyOTPResponse>

// Get user info using access token
export async function getUserInfo(accessToken: string): Promise<GetUserInfoResponse>

// Refresh access token using refresh token
export async function refreshToken(refreshToken: string): Promise<VerifyOTPResponse>

// Logout user
export async function logout(accessToken: string): Promise<{ success: boolean; message: string }>
```

### 2. AuthContext (Updated)

**Location:** `src/contexts/AuthContext.tsx`

Enhanced with Authing.cn integration:

```typescript
// New methods
sendPhoneOTP(args: { phone: string; phoneCountryCode?: string }) => Promise<{ success: boolean; message: string }>
verifyPhoneOTP(args: { phone: string; otp: string; phoneCountryCode?: string }) => Promise<void>

// New state
authingAccessToken: string | null  // Current access token

// Legacy method (for backward compatibility)
loginWithPhone(args: { phone: string; phoneCountryCode?: string }) => Promise<void>
```

**Session Management:**
- Automatically restores user session on app launch
- Checks token expiration and refreshes if needed
- Saves tokens to localStorage

### 3. AuthView (Updated)

**Location:** `src/components/AuthView.tsx`

Two-step authentication UI:

**Step 1: Phone Entry**
- Country selector
- Phone number input with validation
- "Continue" button sends OTP

**Step 2: OTP Verification**
- 6-digit code input
- Auto-formatted input
- "Verify Code" button
- "Back" button to change phone
- "Resend Code" button with 60-second countdown

### 4. Token Storage

**Location:** `src/lib/auth/authStorage.ts`

Secure token management:

```typescript
// Load/save Authing tokens
loadAuthingTokens(): StoredAuthingTokens | null
saveAuthingTokens(tokens: StoredAuthingTokens): void
clearAuthingTokens(): void

// Check token expiration
isAuthingTokenExpired(tokens: StoredAuthingTokens): boolean
```

## Usage Examples

### In Components

```tsx
import { useAuth } from '@/contexts/AuthContext';

function MyComponent() {
  const { user, authingAccessToken, sendPhoneOTP, verifyPhoneOTP, logout } = useAuth();

  // Send OTP
  const handleSendOTP = async () => {
    const result = await sendPhoneOTP({
      phone: '13800138000',
      phoneCountryCode: '+86'
    });
  };

  // Verify OTP
  const handleVerifyOTP = async () => {
    await verifyPhoneOTP({
      phone: '13800138000',
      otp: '123456',
      phoneCountryCode: '+86'
    });
  };

  // Logout
  const handleLogout = () => {
    logout();
  };

  return (
    <div>
      {user ? (
        <>
          <p>Logged in: {user.phone}</p>
          <button onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <p>Not logged in</p>
      )}
    </div>
  );
}
```
