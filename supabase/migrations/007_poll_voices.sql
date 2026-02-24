-- ============================================================================
-- SAUT — Poll Voices (real tweets/posts stored per poll)
-- ============================================================================

create table poll_voices (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  platform text not null default 'x',
  author_name text not null,
  author_handle text not null,
  author_avatar text,
  content text not null,
  stance text not null default 'Neutral',
  engagement integer not null default 0,
  external_id text,
  external_url text,
  posted_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_poll_voices_poll_id on poll_voices(poll_id);
create unique index idx_poll_voices_external_id on poll_voices(external_id) where external_id is not null;

alter table poll_voices enable row level security;

create policy "Public read voices" on poll_voices for select using (true);
create policy "Service insert voices" on poll_voices for insert with check (true);
create policy "Service update voices" on poll_voices for update using (true);
create policy "Service delete voices" on poll_voices for delete using (true);
