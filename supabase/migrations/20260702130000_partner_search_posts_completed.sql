alter table public.partner_search_posts
  add column if not exists is_completed boolean not null default false;

create index if not exists partner_search_posts_is_completed_idx
  on public.partner_search_posts(is_completed);
