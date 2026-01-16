-- HyXpert Supabase schema
--
-- This file is meant to be run once in the Supabase SQL editor.
-- It is written to be safe to re-run (drops/recreates policies).

create extension if not exists pgcrypto;

-- Single unified users table with identity and state

create table if not exists public.app_user (
  user_id uuid primary key,
  provider text not null,
  provider_id text not null,
  phone text,
  email text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_user_provider_key unique (provider, provider_id)
);

-- Indexes for optimal query performance

-- Index for provider-based lookups (covered by unique constraint, but explicit for clarity)
create index if not exists app_user_provider_idx on public.app_user(provider, provider_id);

-- GIN index for efficient JSONB queries on state data
create index if not exists app_user_data_idx on public.app_user using gin(data);

-- Index for temporal queries (e.g., recently updated users)
create index if not exists app_user_updated_at_idx on public.app_user(updated_at desc);

alter table public.app_user enable row level security;

-- Policies

drop policy if exists app_user_select_own on public.app_user;
create policy app_user_select_own
  on public.app_user
  for select
  using (auth.uid() = user_id);

drop policy if exists app_user_insert_own on public.app_user;
create policy app_user_insert_own
  on public.app_user
  for insert
  with check (auth.uid() = user_id);

drop policy if exists app_user_update_own on public.app_user;
create policy app_user_update_own
  on public.app_user
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
