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
onAuthStateChange fires (INITIAL_SESSION on app restore, SIGNED_IN on explicit sign-in)
      │
      ▼
App boots synchronously from local storage (no blocking network fetch). The app does not perform automatic pulls from the server on launch or on sign-in.
      │
      ▼
User data is persisted to Supabase only when the user explicitly clicks "Upload Data to Cloud" in Profile → Options. The server-side `app_user` row is created on first save.
```

---

## Components

### 1. `src/components/AuthView.tsx` — Login UI

Two-step form:

- **Step 1** (`phone` / `email`): user enters their phone number (or email). Pressing Continue or Enter sends the OTP.
- **Step 2** (`otp`): user enters the 6-digit code. Auto-submits as soon as all 6 digits are typed. A 60-second countdown before resend is allowed.

Key UX details:
- Email login can be hidden entirely via `VITE_DISABLE_EMAIL_LOGIN=true`.
- Country selector uses the shared SMS login country list from `src/lib/phone/countries.ts`.
- Phone is always formatted as E.164 (`+<country-code><number>`) before being sent to Supabase.
- OTP input auto-focuses when the step changes.
- Enter key submits the phone/email form.

### 2. `src/contexts/AuthContext.tsx` — Auth State

Wraps Supabase Auth and exposes:

| Value | Description |
|---|---|
| `user` | `{ id, phone, email }` derived from Supabase session |
| `supabaseJwt` | The raw `access_token` — passed as Bearer token to Edge Functions. Note: the app reads localStorage first and does not rely on this value for automatic sync; server calls obtain a fresh token internally before requests. |
| `userId` | UUID from Supabase Auth (`auth.users.id`) |
| `phone` | Phone number from the session |
| `email` | Email from the session |
| `loginSeq` | Increments on every `SIGNED_IN` event. Historically used to trigger a login pull; the app no longer performs automatic pulls — server data is only read when explicitly requested or via server-side tooling. |

Session is bootstrapped from Supabase's persisted storage on app launch (`getSession()`). Auth state changes (sign-in, sign-out, token refresh) are handled via `onAuthStateChange`.

### 3. `supabase/functions/send-sms-hook/` — SMS Delivery

A Supabase **Auth Hook** (Send SMS). Supabase calls this function whenever an OTP needs to be delivered.

- **`index.ts`**: Receives the hook payload `{ phone, otp }`, calls `sendOtpByAliyun`.
- **`_shared/aliyunSms.ts`**: Signs the Aliyun DY SMS API request with HMAC-SHA1 (no SDK — pure `fetch`). Converts E.164 input into the digits-only format Aliyun expects for both CN and international numbers.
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

- Verifies the Bearer token server-side via `admin.auth.getUser(token)` — if the token is expired the function returns `401`.
      - Client-side helpers obtain a fresh token before calling the Edge Function: `supabase.auth.getSession()` is used and, if the token is expired or near-expiry, `supabase.auth.refreshSession()` is called to refresh it. This avoids 401s caused by stale tokens (common when the OS background-kills auto-refresh timers).
- Uses service role key (`SUPABASE_SERVICE_ROLE_KEY` — auto-injected) for DB writes.
- Always **upserts** on `user_id` — creates the `app_user` row on the user's very first save.

Auto-injected env vars used (zero Dashboard config needed):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### 5. `src/pages/Index.tsx` — Cloud Sync Logic

Sync behavior (local-first, manual push):

- The app boots synchronously from localStorage so returning users have an instant UI and can work fully offline.
- There is no automatic pull from the server on app launch or on `SIGNED_IN` events. The app only performs a cross-account safety check: when a different Supabase `userId` is detected, local training data is cleared to prevent leakage.
- Manual Upload: the Profile → Options → "Upload Data to Cloud" button gathers the local `profile`, `hyrox-plans`, `hyrox-active-plan`, and `generated_workouts` and POSTs them to the `user-state` Edge Function. The client obtains a fresh access token before the request to avoid 401s from expired tokens.
- Server reads (pulls) are intentionally manual and not performed automatically by the client.

This design keeps the app fully functional offline and puts the user in control of when data is pushed to the server.

### 6. Find Race Partner Auth Behavior

Find Race Partner posts are shared community records in `public.partner_search_posts`, not part of the local app-state blob.

- Real Supabase Auth users can read shared posts and create/edit/delete their own posts through PostgREST.
- Demo users have `userId='demo-user'` but no `supabaseJwt`, so they cannot publish shared partner posts.
- The create/edit modal shows an inline error when the user is not signed in with a real account or when the Supabase write fails.
- The app keeps a local cache for fast rendering, but cached local-only legacy post ids are ignored unless they are Supabase UUID rows.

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

Find Race Partner uses a separate table:

```sql
create table public.partner_search_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_slug text not null,
  event_name text not null,
  division_key text not null,
  division_label text not null,
  owner_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
  -- See supabase/schema.sql for location, contact, PB, and description fields.
);
```

RLS: signed-in users can read all partner posts, and only the author can insert/update/delete their own rows.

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

1. Add the country metadata to `src/lib/phone/countries.ts`.
2. If the country should be available for SMS login, include its ISO2 in `SMS_LOGIN_COUNTRY_ISO2`.
3. Confirm your Aliyun SMS account, sign, and template are enabled for that destination.
