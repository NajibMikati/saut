-- ============================================================================
-- SAUT — Polls schema
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- ============================================================================

-- Categories enum
create type poll_category as enum (
  'Politics', 'Sports', 'Tech', 'Culture', 'Economics', 'Climate', 'Companies', 'Trending'
);

create type poll_status as enum ('active', 'expired', 'private');
create type tier_type as enum ('free', 'pro', 'enterprise');

-- Polls table
create table polls (
  id text primary key,
  topic text not null,
  status poll_status not null default 'active',
  is_live boolean not null default true,
  created_by text not null default 'system',
  tier_required tier_type not null default 'free',
  sources text[] not null default '{reddit,x}',
  languages text[] not null default '{en}',
  category poll_category not null,
  community_summary text not null default '',
  source_headline text,
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Poll options table
create table poll_options (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  name text not null,
  percentage integer not null default 0,
  post_count integer not null default 0,
  delta_24h real not null default 0,
  keywords text[] not null default '{}',
  sentiment_score integer not null default 50,
  created_at timestamptz not null default now()
);

create index idx_poll_options_poll_id on poll_options(poll_id);
create index idx_polls_category on polls(category);
create index idx_polls_is_live on polls(is_live);
create index idx_polls_created_at on polls(created_at desc);

-- Enable RLS
alter table polls enable row level security;
alter table poll_options enable row level security;

-- Public read access (everyone can see polls)
create policy "Public read polls" on polls for select using (true);
create policy "Public read options" on poll_options for select using (true);

-- Service role can insert/update/delete (for API routes)
create policy "Service insert polls" on polls for insert with check (true);
create policy "Service update polls" on polls for update using (true);
create policy "Service delete polls" on polls for delete using (true);
create policy "Service insert options" on poll_options for insert with check (true);
create policy "Service update options" on poll_options for update using (true);
create policy "Service delete options" on poll_options for delete using (true);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger polls_updated_at
  before update on polls
  for each row execute function update_updated_at();
