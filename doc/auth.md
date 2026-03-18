# Authentication — How It Works

HyXpert uses **Supabase Auth** with **phone OTP** as the primary login method, and optional email OTP. SMS delivery is handled by Aliyun (Alibaba Cloud) via a Supabase Auth hook.

---

## Overview

```
User enters phone
      │
      ▼
AuthView.sendPhoneOTP()
      │  calls supabase.auth.signInWithOtp({ phone })
      ▼
Supabase Auth → fires "Send SMS" hook
      │
      ▼
Edge Function: send-sms-hook
      │  signs request with HMAC-SHA1 → Aliyun DY SMS API
      ▼
User receives SMS with 6-digit OTP
      │
      ▼
AuthView.verifyPhoneOTP()
      │  calls supabase.auth.verifyOtp({ phone, token, type: 'sms' })
      ▼
Supabase Auth validates → issues session (access_token + refresh_token)
      │
      ▼
onAuthStateChange fires SIGNED_IN → loginSeq increments
      │
      ▼
Index.tsx: clears local cache → fetches user data from Edge Function: user-state
      │
      ▼
app_user row upserted in Supabase DB (created on first save)
```

---

## Components

### 1. `src/components/AuthView.tsx` — Login UI

Two-step form:

- **Step 1** (`phone` / `email`): user enters their phone number (or email). Pressing Continue or Enter sends the OTP.
- **Step 2** (`otp`): user enters the 6-digit code. Auto-submits as soon as all 6 digits are typed. A 60-second countdown before resend is allowed.

Key UX details:
- Email login can be hidden entirely via `VITE_DISABLE_EMAIL_LOGIN=true`.
- Country selector only shows supported countries (`SUPPORTED_COUNTRIES = ['CN']` by default).
- Phone is always formatted as E.164 (`+86XXXXXXXXXX`) before being sent to Supabase.
- OTP input auto-focuses when the step changes.
- Enter key submits the phone/email form.

### 2. `src/contexts/AuthContext.tsx` — Auth State

Wraps Supabase Auth and exposes:

| Value | Description |
|---|---|
| `user` | `{ id, phone, email }` derived from Supabase session |
| `supabaseJwt` | The raw `access_token` — passed as Bearer token to Edge Functions |
| `userId` | UUID from Supabase Auth (`auth.users.id`) |
| `phone` | Phone number from the session |
| `email` | Email from the session |
| `loginSeq` | Increments on every `SIGNED_IN` event — triggers cloud sync in `Index.tsx` |

Session is bootstrapped from Supabase's persisted storage on app launch (`getSession()`). Auth state changes (sign-in, sign-out, token refresh) are handled via `onAuthStateChange`.

### 3. `supabase/functions/send-sms-hook/` — SMS Delivery

A Supabase **Auth Hook** (Send SMS). Supabase calls this function whenever an OTP needs to be delivered.

- **`index.ts`**: Receives the hook payload `{ phone, otp }`, calls `sendOtpByAliyun`.
- **`_shared/aliyunSms.ts`**: Signs the Aliyun DY SMS API request with HMAC-SHA1 (no SDK — pure `fetch`). Strips the `+86` prefix for CN numbers.
- **`_shared/verifyHook.ts`**: Verifies the Standard Webhooks HMAC-SHA256 signature from Supabase to ensure the hook is genuine.

Required secrets (set in Supabase Dashboard → Edge Functions → Secrets):
| Name | Value |
|---|---|
| `ALIYUN_ACCESS_KEY_ID` | Aliyun AccessKey ID |
| `ALIYUN_ACCESS_KEY_SECRET` | Aliyun AccessKey Secret |
| `ALIYUN_SMS_SIGN_NAME` | SMS signature name (must match Aliyun console) |
| `ALIYUN_SMS_TEMPLATE_CODE` | SMS template code (e.g. `SMS_123456789`) |
| `SEND_SMS_HOOK_SECRET` | `v1,whsec_<base64>` — used to verify hook origin |

### 4. `supabase/functions/user-state/` — User Data Persistence

Saves and loads per-user app data (profile, training plans, generated workouts).

- Uses `supabase.auth.getUser(token)` to verify the Bearer token. **No manual JWT secret needed** — Supabase verifies server-side.
- Uses service role key (`SUPABASE_SERVICE_ROLE_KEY` — auto-injected) for DB writes.
- Always **upserts** on `user_id` — creates the `app_user` row on the user's very first save.

Auto-injected env vars used (zero Dashboard config needed):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### 5. `src/pages/Index.tsx` — Cloud Sync Logic

Two effects control sync:

**Login sync** (triggered by `loginSeq` increment):
1. Clear all local storage (prevents cross-account data leakage).
2. Fetch remote state from `user-state` Edge Function.
3. If remote data exists → hydrate local React state and localStorage.
4. If no remote data → user starts with onboarding (clean slate).
5. Set `syncedLoginSeq = loginSeq` to mark sync complete.

**Save effect** (runs after sync completes, debounced 400ms):
- Collects current profile, plans, activePlanId, generatedWorkouts.
- POSTs to `user-state` to persist to Supabase DB.
- Fires again whenever any of these values change.

---

## Database

```sql
create table public.app_user (
  user_id    uuid primary key,         -- = auth.users.id
  provider   text not null,            -- always 'supabase'
  provider_id text not null,           -- = user_id (Supabase UUID)
  phone      text,
  email      text,
  data       jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Row-level security: users can only read/write their own row (`auth.uid() = user_id`). The Edge Function uses the service role key to bypass RLS for writes.

---

## Admin Accounts

Accounts listed in `VITE_ADMIN_ACCOUNTS` (comma-separated in `.env`) automatically receive Pro access, bypassing RevenueCat subscription checks.

- Email entries: matched case-insensitively.
- Phone entries: all non-digit characters stripped before comparison, so `+8618810797912` and `8618810797912` both match.

See `src/config/adminAccounts.ts`.

---

## Environment Variables

| Variable | Where | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | `.env` | Supabase anon/publishable key |
| `VITE_DISABLE_EMAIL_LOGIN` | `.env` | Set `true` to hide email login tab |
| `VITE_ADMIN_ACCOUNTS` | `.env` | Comma-separated admin emails/phones |
| `SUPABASE_SERVICE_ROLE_KEY` | Auto-injected | Used by Edge Functions (not in `.env`) |

---

## Adding a New Supported Country

1. In `AuthView.tsx`, add the ISO2 code to `SUPPORTED_COUNTRIES`.
2. Ensure the country exists in `src/lib/phone/countries.ts`.
3. In `send-sms-hook/_shared/aliyunSms.ts`, update the dial-code stripping logic if the country requires it (currently only `+86` is stripped).
