-- Partner search posts are global community content.
-- Signed-in users can read the feed; only the author can write their own rows.

create extension if not exists pgcrypto;

create table if not exists public.partner_search_posts (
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

create index if not exists partner_search_posts_created_at_idx
  on public.partner_search_posts(created_at desc);
create index if not exists partner_search_posts_user_id_idx
  on public.partner_search_posts(user_id);
create index if not exists partner_search_posts_event_slug_idx
  on public.partner_search_posts(event_slug);
create index if not exists partner_search_posts_event_country_idx
  on public.partner_search_posts(event_country);
create index if not exists partner_search_posts_event_region_idx
  on public.partner_search_posts(event_region);
create index if not exists partner_search_posts_division_key_idx
  on public.partner_search_posts(division_key);
create index if not exists partner_search_posts_is_completed_idx
  on public.partner_search_posts(is_completed);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists partner_search_posts_set_updated_at on public.partner_search_posts;
create trigger partner_search_posts_set_updated_at
  before update on public.partner_search_posts
  for each row
  execute function public.set_updated_at();

alter table public.partner_search_posts enable row level security;

drop policy if exists partner_search_posts_select_authenticated on public.partner_search_posts;
create policy partner_search_posts_select_authenticated
  on public.partner_search_posts for select
  to authenticated
  using (true);

drop policy if exists partner_search_posts_insert_own on public.partner_search_posts;
create policy partner_search_posts_insert_own
  on public.partner_search_posts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists partner_search_posts_update_own on public.partner_search_posts;
create policy partner_search_posts_update_own
  on public.partner_search_posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists partner_search_posts_delete_own on public.partner_search_posts;
create policy partner_search_posts_delete_own
  on public.partner_search_posts for delete
  to authenticated
  using (auth.uid() = user_id);
