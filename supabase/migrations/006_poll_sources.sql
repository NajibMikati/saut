-- ============================================================================
-- SAUT — Poll Sources (multiple sources per poll with stance classification)
-- ============================================================================

create table poll_sources (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  source_name text not null,
  headline text not null,
  url text not null,
  favicon text,
  stance text not null default 'Neutral',
  credibility text not null default 'HIGH CREDIBILITY',
  image_url text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_poll_sources_poll_id on poll_sources(poll_id);

alter table poll_sources enable row level security;

create policy "Public read sources" on poll_sources for select using (true);
create policy "Service insert sources" on poll_sources for insert with check (true);
create policy "Service update sources" on poll_sources for update using (true);
create policy "Service delete sources" on poll_sources for delete using (true);
