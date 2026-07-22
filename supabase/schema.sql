-- HyXpert — complete database schema
--
-- Run this in the Supabase SQL editor to create (or fully reset) the database.
-- Safe to re-run: drops all app tables first, then recreates everything clean.
-- Supabase Auth tables in the `auth` schema are managed by Supabase and are NOT touched here.
--
-- Tables:
--   public.app_user               — one row per authenticated user; stores identity + all app state (jsonb)
--   public.partner_search_posts   — community race partner posts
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

drop table if exists public.partner_search_posts cascade;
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
-- 3. Partner search posts
--    Global feed for signed-in users. Authors can edit/delete their own posts.
-- ============================================================

create table public.partner_search_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  event_slug text not null,
  event_name text not null,
  event_date_label text not null default '',
  event_location text not null default '',
  event_region text,
  event_country text,
  event_flag_code text,

  division_key text not null,
  division_label text not null,

  owner_name text not null,
  contact_email text,
  contact_wechat text,
  contact_xiaohongshu text,
  contact_douyin text,

  owner_pb_open_seconds integer,
  owner_pb_open_formatted text,
  owner_pb_pro_seconds integer,
  owner_pb_pro_formatted text,
  show_pb boolean not null default true,
  is_completed boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint partner_search_posts_event_slug_not_blank check (btrim(event_slug) <> ''),
  constraint partner_search_posts_event_name_not_blank check (btrim(event_name) <> ''),
  constraint partner_search_posts_division_key_not_blank check (btrim(division_key) <> ''),
  constraint partner_search_posts_division_label_not_blank check (btrim(division_label) <> ''),
  constraint partner_search_posts_owner_name_not_blank check (btrim(owner_name) <> ''),
  constraint partner_search_posts_contact_required check (
    nullif(btrim(coalesce(contact_email, '')), '') is not null
    or nullif(btrim(coalesce(contact_wechat, '')), '') is not null
    or nullif(btrim(coalesce(contact_xiaohongshu, '')), '') is not null
    or nullif(btrim(coalesce(contact_douyin, '')), '') is not null
  ),
  constraint partner_search_posts_open_pb_non_negative check (
    owner_pb_open_seconds is null or owner_pb_open_seconds >= 0
  ),
  constraint partner_search_posts_pro_pb_non_negative check (
    owner_pb_pro_seconds is null or owner_pb_pro_seconds >= 0
  )
);

create index partner_search_posts_created_at_idx on public.partner_search_posts(created_at desc);
create index partner_search_posts_user_id_idx on public.partner_search_posts(user_id);
create index partner_search_posts_event_slug_idx on public.partner_search_posts(event_slug);
create index partner_search_posts_event_country_idx on public.partner_search_posts(event_country);
create index partner_search_posts_event_region_idx on public.partner_search_posts(event_region);
create index partner_search_posts_division_key_idx on public.partner_search_posts(division_key);
create index partner_search_posts_is_completed_idx on public.partner_search_posts(is_completed);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger partner_search_posts_set_updated_at
  before update on public.partner_search_posts
  for each row
  execute function public.set_updated_at();

-- ============================================================
-- 4. Row-level security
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

alter table public.partner_search_posts enable row level security;

create policy partner_search_posts_select_authenticated
  on public.partner_search_posts for select
  to authenticated
  using (true);

create policy partner_search_posts_insert_own
  on public.partner_search_posts for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy partner_search_posts_update_own
  on public.partner_search_posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy partner_search_posts_delete_own
  on public.partner_search_posts for delete
  to authenticated
  using (auth.uid() = user_id);
