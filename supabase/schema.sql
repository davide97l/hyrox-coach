-- HyXpert — complete database schema
--
-- Run this in the Supabase SQL editor to create (or fully reset) the database.
-- Safe to re-run: drops all app tables first, then recreates everything clean.
-- Supabase Auth tables in the `auth` schema are managed by Supabase and are NOT touched here.
--
-- Tables:
--   public.app_user   — one row per authenticated user; stores identity + all app state (jsonb)
--
-- Edge Functions that write to this DB:
--   user-state        — GET / POST app state (profile, plans, workouts)

-- ============================================================
-- 0. Extensions
-- ============================================================

create extension if not exists pgcrypto;

-- ============================================================
-- 1. Drop (for clean reset)
-- ============================================================

drop table if exists public.app_user cascade;

-- ============================================================
-- 2. app_user
--    One row per Supabase Auth user.
--    user_id  = auth.users.id  (UUID)
--    provider = 'supabase' (always, for future-proofing)
--    data     = full app state blob (profile, savedPlans, activePlanId, generatedWorkouts)
-- ============================================================

create table public.app_user (
  user_id     uuid        primary key,
  provider    text        not null default 'supabase',
  provider_id text        not null,                       -- = user_id for Supabase Auth
  phone       text,
  email       text,
  data        jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint app_user_provider_key unique (provider, provider_id)
);

-- Indexes
create index app_user_provider_idx    on public.app_user(provider, provider_id);
create index app_user_data_idx        on public.app_user using gin(data);
create index app_user_updated_at_idx  on public.app_user(updated_at desc);

-- ============================================================
-- 3. Row-level security
--    The user-state Edge Function uses the service_role key
--    (bypasses RLS) for all writes, so RLS is a read safety net.
-- ============================================================

alter table public.app_user enable row level security;

create policy app_user_select_own
  on public.app_user for select
  using (auth.uid() = user_id);

create policy app_user_insert_own
  on public.app_user for insert
  with check (auth.uid() = user_id);

create policy app_user_update_own
  on public.app_user for update
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
