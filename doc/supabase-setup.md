# Supabase Setup (HyXpert)

This app uses **Supabase Edge Functions** + a single Postgres table (`app_user`) to store the user's entire local state (profile, plans, generated workouts) as one JSON blob, plus provider identity mapping.

The design is **auth-provider agnostic**: users are identified by a stable `user_id` (UUID), with `provider`/`provider_id` columns for phone/email/Authing/etc. All data lives in one optimized table.

Important: the current “phone login” is **simulated** (no SMS verification). It mints an **HS256** dev session token that **cannot** be used with PostgREST directly (Supabase Auth tokens are ES256). Therefore **all DB reads/writes must go through the `user-state` Edge Function**.

## 1) Create a Supabase project

- Create a project at https://supabase.com
- Copy your project values from **Settings → API**:
  - Project URL
  - `anon` (publishable) API key
  - `service_role` key (server-side only)

## 2) Create the database table

Run the SQL in [supabase/schema.sql](../supabase/schema.sql) in:

- Supabase Dashboard → **SQL Editor** → New query → paste → Run

This creates:
- `public.app_user` - single optimized table with:
  - `user_id` (UUID primary key)
  - `provider`, `provider_id` (identity mapping with unique constraint)
  - `phone` (optional, for phone-based auth)
  - `data` (JSONB blob for profile/plans/workouts)
  - `created_at`, `updated_at` timestamps
- Indexes optimized for:
  - Provider lookups (unique constraint + explicit index)
  - Phone lookups (partial index where phone is not null)
  - JSONB queries (GIN index on data column)
  - Temporal queries (index on updated_at desc)
- RLS enabled + basic policies (kept for future compatibility if you later switch to real Supabase Auth)

## 3) Configure Edge Function secrets

These secrets must be set on Supabase (not in any `VITE_*` env var):

- `JWT_SECRET`: used to sign/verify the simulated session token
- `SUPABASE_SECRET_KEY`: your Supabase `service_role` key (server-side only) used by `user-state` to access the DB

Using the Supabase CLI:

```bash
npx supabase secrets set JWT_SECRET="<random-long-secret>"
npx supabase secrets set SUPABASE_SECRET_KEY="<your-supabase-service-role-key>"
```

Notes:
- Never expose `SUPABASE_SECRET_KEY` or `JWT_SECRET` to the client.
- If your CLI rejects `SUPABASE_SECRET_KEY` as a name, set it in the Supabase Dashboard secrets UI, or set `SERVICE_ROLE_KEY` instead (the function accepts it as a fallback).

## 4) Deploy Edge Functions

This repo contains two Edge Functions:

- `phone-login`: accepts `{ phone: "+<country><digits>" }` and returns `{ supabaseJwt, userId, phone }`
- `user-state`: verifies `supabaseJwt` using `JWT_SECRET` and then reads/writes `app_user` using `SUPABASE_SECRET_KEY`

How future non-phone auth still works:
- Any future login mechanism just needs to mint the same kind of session token with `sub=<user_id>`, `provider=<type>`, `provider_id=<identity>`.
- The `user-state` function automatically maintains the user record in the single `app_user` table.

Deploy them:

```bash
npm run supabase:functions:deploy
```

Config is in [supabase/config.toml](../supabase/config.toml) (both functions set `verify_jwt = false` because we do verification ourselves).

## 5) Configure the app client env

Client-side `.env` only contains safe `VITE_*` values.

Create your local `.env` (not committed) based on [.env.example](../.env.example):

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Optional override:

```dotenv
# If you want to point at a different phone-login URL
# VITE_SUPABASE_AUTH_EXCHANGE_URL=
```

## 6) How the login + sync flow works

1. UI calls `phone-login` with a phone string.
2. Function returns:
   - `userId`: deterministic UUID derived from phone
   - `supabaseJwt`: dev session token (HS256)
3. App stores the token in localStorage (`hyrox-supabase-jwt`) and stores `{ userId, phone }` as a simulated session.
4. On login:
   - app calls `GET /functions/v1/user-state?userId=...` to hydrate profile/plans/generated workouts
5. On changes:
   - app debounces and calls `POST /functions/v1/user-state` to upsert the JSON blob

## 7) Quick verification

- Start the app: `npm run dev`
- Log in via the phone screen
- In Supabase Dashboard → Table Editor → `app_user`
  - you should see a row created/updated for your user with provider='phone'

If the table stays empty:
- confirm `SUPABASE_SECRET_KEY` (or `SERVICE_ROLE_KEY`) and `JWT_SECRET` are set in Supabase secrets
- confirm functions are deployed
- check browser network tab for `user-state` errors
