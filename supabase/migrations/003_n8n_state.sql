-- ============================================================================
-- SAUT — n8n workflow state tables (replaces Redis)
-- Run in Supabase SQL Editor
-- ============================================================================

-- Track processed articles to avoid duplicates
create table processed_articles (
  id bigint generated always as identity primary key,
  url text not null unique,
  title text,
  source text,
  processed_at timestamptz not null default now()
);

create index idx_processed_articles_url on processed_articles(url);

-- Track daily poll creation limits
create table daily_poll_counts (
  id bigint generated always as identity primary key,
  date_key date not null unique default current_date,
  count integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Enable RLS with public access (service role from n8n / API)
alter table processed_articles enable row level security;
alter table daily_poll_counts enable row level security;

create policy "Full access processed_articles" on processed_articles for all using (true) with check (true);
create policy "Full access daily_poll_counts" on daily_poll_counts for all using (true) with check (true);
