-- Migration: SMS tables for Supabase Auth + Aliyun SMS Hook
-- Run this in the Supabase SQL editor

-- Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  nickname text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- SMS audit logs
create table if not exists public.sms_audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid null references auth.users(id) on delete set null,
  phone text not null,
  scene text not null default 'login',
  provider text not null default 'aliyun',
  provider_request_id text null,
  provider_code text null,
  provider_message text null,
  success boolean not null default false,
  error_message text null,
  created_at timestamptz not null default now()
);

alter table public.sms_audit_logs enable row level security;

drop policy if exists "Users can view own sms audit logs" on public.sms_audit_logs;
create policy "Users can view own sms audit logs"
  on public.sms_audit_logs for select to authenticated
  using (auth.uid() = user_id);

-- SMS rate limits (only accessed by service_role from Edge Functions)
create table if not exists public.sms_rate_limits (
  phone text primary key,
  last_sent_at timestamptz not null,
  day_count int not null default 1,
  day_bucket date not null default current_date,
  updated_at timestamptz not null default now()
);

alter table public.sms_rate_limits enable row level security;
-- No RLS policies — only accessed via service_role from Edge Functions
