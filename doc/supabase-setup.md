# Supabase Setup (HyXpert)

This app uses **Supabase Auth**, **Supabase Edge Functions**, and Postgres tables:

- `public.app_user` stores each user's local app state (profile, plans, generated workouts) as one JSON blob.
- `public.partner_search_posts` stores shared Find Race Partner posts.

Per-user app state is written through the `user-state` Edge Function. Find Race Partner posts are community data and are read/written directly through Supabase PostgREST with Row Level Security.

## 1) Create a Supabase project

- Create a project at https://supabase.com
- Copy your project values from **Settings → API**:
  - Project URL
  - `anon` (publishable) API key
  - `service_role` key (server-side only)

## 2) Create the database tables

Run the SQL in [supabase/schema.sql](../supabase/schema.sql) in:

- Supabase Dashboard → **SQL Editor** → New query → paste → Run

This creates:
- `public.app_user` - single optimized table with:
  - `user_id` (UUID primary key)
  - `provider`, `provider_id` (identity mapping with unique constraint)
  - `phone` (optional, for phone-based auth)
  - `data` (JSONB blob for profile/plans/workouts)
  - `created_at`, `updated_at` timestamps
- `public.partner_search_posts` - shared race partner posts with:
  - race, location, country/region, and division fields
  - owner display name, contact fields, optional PB fields, and description
  - `user_id` linked to `auth.users.id`
- Indexes optimized for:
  - Provider lookups (unique constraint + explicit index)
  - JSONB queries (GIN index on data column)
  - Temporal queries (index on updated_at desc)
  - Partner-post filtering by owner, event, country/region, and division
- RLS enabled:
  - `app_user`: users can access their own row
  - `partner_search_posts`: signed-in users can read all posts; only the author can insert/update/delete their own rows

Important: `schema.sql` is reset-style SQL and drops app tables first. Use migrations for production projects instead of running the reset schema against live data.

## 3) Configure Edge Function secrets

These secrets must be set on Supabase Edge Functions where applicable (not in any `VITE_*` env var):

- `SUPABASE_SERVICE_ROLE_KEY`: auto-injected by Supabase and used by `user-state`
- Aliyun SMS and hook verification secrets for `send-sms-hook`

Using the Supabase CLI:

```bash
npx supabase secrets set ALIYUN_ACCESS_KEY_ID="..."
npx supabase secrets set ALIYUN_ACCESS_KEY_SECRET="..."
npx supabase secrets set ALIYUN_SMS_SIGN_NAME="..."
npx supabase secrets set ALIYUN_SMS_TEMPLATE_CODE="..."
npx supabase secrets set SEND_SMS_HOOK_SECRET="..."
```

Notes:
- Never expose service-role or secret keys to the client.
- Client `.env` must contain only publishable `VITE_*` values.

## 4) Deploy Edge Functions

This repo contains these active Edge Functions:

- `send-sms-hook`: Supabase Auth SMS hook that sends OTPs through Aliyun.
- `user-state`: verifies the Supabase Auth Bearer token and reads/writes `app_user`.
- `delete-account`: deletes the current Supabase Auth user and associated app data.
- `hyresult-athlete`: server-side HYRESULT scraper/API helper.

Demo auth is client-side only and does not produce a real Supabase Auth session. Demo users can use local training features, but cannot publish Find Race Partner posts.

Deploy them:

```bash
npm run supabase:functions:deploy
```

Config is in [supabase/config.toml](../supabase/config.toml).

## 5) Configure the app client env

Client-side `.env` only contains safe `VITE_*` values.

Create your local `.env` (not committed) based on [.env.example](../.env.example):

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Optional override:

```dotenv
# Optional demo bypass credentials for local/review builds
# VITE_DEMO_PHONE=
# VITE_DEMO_OTP=
```

## 6) How the login + sync flow works

1. UI calls Supabase Auth OTP for phone or email login.
2. Supabase Auth issues a real session (`access_token`, refresh token, and `auth.users.id`).
3. The app boots from local storage for instant offline-friendly startup.
4. Profile -> Options -> Upload Data to Cloud calls `user-state` to upsert the app-state blob.
5. Find Race Partner calls PostgREST directly against `partner_search_posts`.
6. Demo auth has `userId='demo-user'` and no `supabaseJwt`; it cannot write shared partner posts.

## 7) Quick verification

- Start the app: `npm run dev`
- Log in with a real Supabase Auth account, not the demo account
- In Supabase Dashboard → Table Editor → `app_user`
  - after Profile -> Options -> Upload Data to Cloud, you should see a row created/updated for your user with `provider='supabase'`
- Create a Find Race Partner post
- In Supabase Dashboard → Table Editor → `partner_search_posts`
  - you should see a row with `user_id` equal to the authenticated Supabase user id

If `partner_search_posts` stays empty:
- confirm the app is running a build that includes the partner-post Supabase adapter
- confirm the user is a real Supabase Auth user, not `demo-user`
- check the inline modal error and browser/native logs for `[partner-search] create failed`
- confirm RLS policies from `20260630_partner_search_posts.sql` are applied
