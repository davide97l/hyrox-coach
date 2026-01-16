# Authing + Supabase Verification

## Purpose
This document describes how Authing authentication is verified by Supabase Edge Functions and how Authing users are mapped to Supabase users.

## Flow Summary
1. Client verifies OTP with Authing (phone or email).
2. Client receives Authing access token.
3. Client calls `phone-login` Edge Function with the Authing token and user id.
4. `phone-login` verifies the Authing token, maps the user to a UUID, and mints a Supabase session JWT.
5. Client stores the Supabase JWT and uses it to call `user-state` for data sync.

## Edge Functions
### phone-login
Location: supabase/functions/phone-login/index.ts

Responsibilities:
- Verify Authing JWT using HS256 (AUTHING_SECRET) or RS256 (JWKS).
- Validate issuer and audience.
- Map `provider_id` (Authing user id) → UUID `user_id`.
- Mint Supabase JWT with claims:
  - `sub` = UUID user_id
  - `provider` = "authing"
  - `provider_id` = Authing user id
  - `phone` / `email` if present
  - `role` = "authenticated"
- Upsert user record in `app_user`.

### user-state
Location: supabase/functions/user-state/index.ts

Responsibilities:
- Verify Supabase session JWT with `JWT_SECRET`.
- Use `sub` as `user_id`.
- Read/write `app_user.data` JSON blob.

## Required Supabase Secrets
Set these in Supabase Edge Function secrets (Dashboard or CLI):
- `JWT_SECRET`
- `SUPABASE_SECRET_KEY` (or `SERVICE_ROLE_KEY`)
- `AUTHING_APP_HOST`
- `AUTHING_APP_ID`
- `AUTHING_SECRET` (for HS256 verification)

## Token Verification
Authing tokens can be signed with:
- **HS256**: verified using `AUTHING_SECRET`.
- **RS256**: verified using JWKS at `${AUTHING_APP_HOST}/oidc/.well-known/jwks.json`.

The verifier enforces:
- `issuer` = `AUTHING_APP_HOST` (no trailing slash)
- `audience` = `AUTHING_APP_ID`

## Database Schema
`public.app_user` must include:
- `user_id` UUID primary key
- `provider`, `provider_id` (NOT NULL)
- `phone` (optional)
- `email` (optional)
- `data` JSONB

## Client Requirements
- Store Supabase JWT from `phone-login`.
- Include `Authorization: Bearer <supabaseJwt>` for `user-state` GET/POST.

## Troubleshooting
- 401 Invalid Authing token: confirm `AUTHING_APP_HOST`, `AUTHING_APP_ID`, and `AUTHING_SECRET`.
- 401 Unauthorized on user-state: ensure Supabase JWT is sent in `Authorization` header.
- DB constraint errors: ensure `provider` and `provider_id` are included in JWT claims (phone-login handles this).
