# Agent Onboarding: Deploying and Testing HyXpert

This document is for a new developer or coding agent joining this repo. It records the deployment and testing information that is easy to miss when starting from the code alone.

## Ground Rules

- Do not commit secret values. `.env`, `.env.*`, and `supabase/.temp/` are intentionally ignored.
- It is acceptable to record public identifiers such as the Supabase project ref, app id, and domain names.
- Before editing, run `git status --short`; this workspace may contain user-owned uncommitted changes.
- Prefer the live code and current scripts over older docs when they disagree.

## Project Snapshot

- App name: `HyXpert`
- Main app stack: Vite, React, TypeScript, Tailwind, shadcn/ui, Capacitor
- Web build output: `dist/`
- Capacitor app id: `com.hyxpert.app`
- iOS associated domains: `hyxpert.cn`, `www.hyxpert.cn`
- Supabase project name from local CLI link: `HyXpert`
- Supabase project ref: `qefbfkwsazmrfnbpnqmv`
- Supabase URL: `https://qefbfkwsazmrfnbpnqmv.supabase.co`
- Separate landing site package: `site/`, built with Parcel and released as a Docker image

## Local Setup

Install dependencies from the repo root:

```bash
npm install
```

The local environment used for this document:

```bash
node --version   # v25.9.0 locally; no package.json engine is declared
npm --version    # 11.12.1 locally
npx cap --version       # 7.4.4 locally
npx supabase --version  # 2.105.0 locally
```

Create a local `.env` from `.env.example`, then fill values from the project owner or the relevant dashboards. The local `.env` currently contains more keys than `.env.example`, so check this list rather than relying only on the example file.

Client-side env vars used by the app:

| Variable | Required | Notes |
|---|---:|---|
| `VITE_SUPABASE_URL` | Yes | Use `https://qefbfkwsazmrfnbpnqmv.supabase.co` for the current project. |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon/publishable key from Settings -> API. Do not put service role keys here. |
| `VITE_DEBUG_MODE` | Dev only | `true` enables dev bypass behavior such as running without RevenueCat. |
| `VITE_REVENUECAT_API_KEY` | Production yes | Required when `VITE_DEBUG_MODE` is not `true`. |
| `VITE_SENTRY_DSN` | Optional | Client-side Sentry DSN. |
| `VITE_DISABLE_EMAIL_LOGIN` | Optional | Set `true` to hide email login. |
| `VITE_ADMIN_ACCOUNTS` | Optional | Comma-separated emails or phone numbers with Pro access override. |
| `VITE_DEMO_PHONE` | Optional | Demo bypass phone, digits are normalized in code. |
| `VITE_DEMO_OTP` | Optional | Demo bypass OTP for the demo phone. |

## Supabase Access and Secrets

Required access:

- Supabase dashboard access to project `qefbfkwsazmrfnbpnqmv`.
- Supabase CLI login token if deploying from local CLI.
- Supabase anon/publishable key for local and hosted client env.
- Supabase service role key access only for server-side use and Supabase dashboard verification. Do not expose it in `VITE_*`.

Link the CLI if needed:

```bash
npx supabase login
npx supabase link --project-ref qefbfkwsazmrfnbpnqmv
```

Current Edge Functions:

| Function | Path | Auth/JWT note |
|---|---|---|
| `user-state` | `supabase/functions/user-state/` | Verifies Supabase Auth Bearer token via `admin.auth.getUser`. |
| `send-sms-hook` | `supabase/functions/send-sms-hook/` | Used by Supabase Auth SMS hook to send OTP through Aliyun. |
| `delete-account` | `supabase/functions/delete-account/` | Deploy with `--no-verify-jwt`; verifies token internally. |
| `hyresult-athlete` | `supabase/functions/hyresult-athlete/` | Deploy with `--no-verify-jwt`; proxies/scrapes HYRESULT data. |

Supabase auto-injected function env vars used by current code:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Manual Supabase Edge Function secrets needed for SMS and demo delete:

| Secret | Used by | Notes |
|---|---|---|
| `ALIBABA_CLOUD_ACCESS_KEY_ID` | `send-sms-hook` | Aliyun SMS access key id. |
| `ALIBABA_CLOUD_ACCESS_KEY_SECRET` | `send-sms-hook` | Aliyun SMS access key secret. |
| `ALIYUN_SMS_SIGN_NAME` | `send-sms-hook` | Must match Aliyun console SMS sign. |
| `ALIYUN_SMS_TEMPLATE_CODE` | `send-sms-hook` | Template expects `{ code }`. |
| `DEMO_PHONE` | `delete-account` | Server-side match for deleting demo account data. |

Set secrets with the CLI or dashboard:

```bash
npx supabase secrets set ALIBABA_CLOUD_ACCESS_KEY_ID="..."
npx supabase secrets set ALIBABA_CLOUD_ACCESS_KEY_SECRET="..."
npx supabase secrets set ALIYUN_SMS_SIGN_NAME="..."
npx supabase secrets set ALIYUN_SMS_TEMPLATE_CODE="..."
npx supabase secrets set DEMO_PHONE="..."
```

The current `send-sms-hook` code does not read `SEND_SMS_HOOK_SECRET` or `SEND_SMS_HOOK_SHARED_SECRET`; older docs/example env mention hook secrets with inconsistent names.

## Database

Current app data tables:

- `public.app_user`
  - Stores one JSON blob per Supabase Auth user in `data`
  - Written by `user-state`
- `public.partner_search_posts`
  - Stores shared Find Race Partner posts
  - Read/written directly from the app through Supabase PostgREST
  - Requires a real Supabase Auth session; demo users do not get a Supabase JWT and cannot publish online partner posts
- Source schema: `supabase/schema.sql`

Important: `supabase/schema.sql` is a reset-style schema and starts by dropping app tables including `public.app_user` and `public.partner_search_posts`. Do not run it against production unless a reset is intended. For an existing production project, review migrations and dashboard state first.

Older migration context:

- `supabase/migrations/20260113_remote_baseline.sql` is a local placeholder for the remote production baseline already recorded in Supabase migration history.
- `supabase/migrations/20260308_sms_tables.sql` creates older `profiles`, `sms_audit_logs`, and `sms_rate_limits` tables.
- `supabase/migrations/20260318_drop_unused_tables.sql` drops those tables after the Authing to Supabase Auth migration.
- `supabase/migrations/20260630_partner_search_posts.sql` creates the shared partner-post table, indexes, updated-at trigger, and RLS policies.
- Current `send-sms-hook` does not write SMS audit/rate-limit tables.

## Deploy Commands

### Main web app

```bash
npm run build:web
npm run preview
```

Deploy the generated `dist/` directory to the chosen web host. The README still contains generic Lovable placeholders, so confirm the real Lovable or hosting project with the owner before publishing.

### Supabase functions

Deploy functions individually until the package script is fixed:

```bash
npx supabase functions deploy user-state
npx supabase functions deploy send-sms-hook
npx supabase functions deploy delete-account --no-verify-jwt
npx supabase functions deploy hyresult-athlete --no-verify-jwt
```

Or deploy all active functions with:

```bash
npm run supabase:functions:deploy
```

After deploying `send-sms-hook`, configure Supabase Auth phone OTP delivery in the Supabase dashboard so the SMS hook endpoint is used:

```text
https://qefbfkwsazmrfnbpnqmv.supabase.co/functions/v1/send-sms-hook
```

### iOS

Development:

```bash
npm run ios:devices
npm run dev:ios
```

The current `dev:ios:cap` script targets an `iPhone 17` simulator by name. If that simulator is not installed, change the target name in the command or run Capacitor manually.

Production app project:

```bash
npm run prod:ios
```

Required external access:

- Apple Developer account/team for `com.hyxpert.app`
- App Store Connect access if distributing
- Provisioning/signing setup in Xcode
- Associated domain control for `hyxpert.cn` and `www.hyxpert.cn`

### Android

Development:

```bash
npm run android:emulators
npm run dev:android
```

Production app project:

```bash
npm run prod:android
```

Required external access:

- Android signing keystore and passwords for release builds
- Google Play Console access if distributing
- Optional `android/app/google-services.json` if enabling services that need it; the current build file handles it as optional

### Landing site Docker package

The `site/` directory is separate from the main Vite app. It syncs `landing.html`, `resources/`, and `screens/`, then builds a Parcel site.

```bash
cd site
yarn install
yarn build
yarn docker:release
```

Required external access:

- Docker registry credentials for `docker.peakwalk.tech/hyxpert/site`
- Base image access for `docker.peakwalk.tech/hyxpert/nginx:alpine`

## Verification Commands

Current checks from this workspace on 2026-06-05:

```bash
npx tsc --noEmit
```

Status: passes.

```bash
npm run build:web
```

Status: passes. Vite warns that the largest JS chunk is over 500 kB and Browserslist data is old.

```bash
npm run lint
```

Status: fails currently because ESLint traverses generated iOS `DerivedData` files and hits missing `@typescript-eslint/no-unused-vars` rule definitions there. Source files also have existing hook/fast-refresh warnings. Do not treat lint as a clean gate until generated iOS build output is excluded or removed.

There is no `npm test` script in `package.json`.

## Manual Smoke Test Checklist

Run the app locally:

```bash
npm run dev:web
```

Open `http://localhost:5173/`, then check:

- App loads without missing env errors.
- Language switching still works.
- Onboarding can create a profile and training plan.
- Workout generation creates workouts and persists locally.
- Workout timer opens from `/settings/workout-timer`.
- Demo auth works if `VITE_DEMO_PHONE` and `VITE_DEMO_OTP` are set.
- Real phone OTP works only when Supabase Auth, Aliyun secrets, and the SMS hook are configured.
- Email OTP works if email login is enabled in env and Supabase Auth allows it.
- Profile -> Options -> Upload Data to Cloud writes an `app_user` row.
- Account deletion removes the Supabase Auth user and `app_user` row for a real user.
- Demo account deletion works only if Supabase function secret `DEMO_PHONE` matches the demo phone.
- Find Race Partner loads shared posts from `partner_search_posts`.
- Creating, editing, and deleting Find Race Partner posts works only for real Supabase Auth users, not demo users.
- Partner post creation shows an inline modal error if the user is not signed in with a real account or if the Supabase write fails.
- HYRESULT pages load when `hyresult-athlete` is deployed:
  - `/profile/hyresult`
  - `/profile/hyresult/rankings`
  - `/profile/hyresult/events`
- Offline mode does not block local plan/workout usage.

## Known Stale or Risky Spots

- `README.md` still has generic Lovable placeholders.
- `doc/authing-*` describes older Authing-era flows. Current code uses Supabase Auth OTP plus `send-sms-hook`.
- `package.json` has `cap:sync`, `cap:ios`, and `cap:android` scripts that call `npm run build`; there is no `build` script. Use `prod:ios` or `prod:android`, or fix the scripts deliberately.
- `.env.example` omits some current local env vars such as `VITE_REVENUECAT_API_KEY`, `VITE_DISABLE_EMAIL_LOGIN`, `VITE_DEMO_PHONE`, and `VITE_DEMO_OTP`.
- `send-sms-hook` logs request body and Aliyun responses. Review logging before production if OTP logging is unacceptable.

## Useful Files

| File | Why it matters |
|---|---|
| `package.json` | Main scripts and dependencies. |
| `.env.example` | Starting point for client env, but currently incomplete. |
| `src/lib/supabaseClient.ts` | Supabase client setup and required client env. |
| `src/contexts/AuthContext.tsx` | Supabase Auth OTP, demo auth, delete-account call. |
| `src/lib/cloud/userState.ts` | Manual cloud load/save calls to `user-state`. |
| `src/lib/partnerSearchPosts.ts` | Direct Supabase PostgREST adapter for Find Race Partner posts. |
| `src/components/PartnerSearchView.tsx` | Find Race Partner feed, filters, detail view, edit/delete UI. |
| `src/components/CreatePartnerPostModal.tsx` | Race selection and partner-post create/edit form. |
| `src/config/appConfig.ts` | RevenueCat and app-level env behavior. |
| `src/lib/hyresult.ts` | Client calls to `hyresult-athlete`. |
| `supabase/functions/` | Edge Function source. |
| `supabase/schema.sql` | Current database schema, reset-style. |
| `capacitor.config.ts` | Capacitor webDir and dev server behavior. |
| `ios/App/App/App.entitlements` | iOS associated domains. |
| `android/app/build.gradle` | Android app id/version/signing baseline. |
| `site/package.json` | Separate landing site build/release flow. |
