-- ============================================================================
-- SAUT — Poll trends (vote snapshots over time)
-- Run in Supabase SQL Editor
-- ============================================================================

create table poll_trends (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  option_name text not null,
  percentage real not null,
  snapshot_at timestamptz not null default now()
);

create index idx_poll_trends_poll_id on poll_trends(poll_id);
create index idx_poll_trends_snapshot on poll_trends(poll_id, snapshot_at desc);

alter table poll_trends enable row level security;
create policy "Public read trends" on poll_trends for select using (true);
create policy "Service write trends" on poll_trends for all using (true) with check (true);

