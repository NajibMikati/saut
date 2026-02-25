-- ============================================================================
-- SAUT — Votes and Comments
-- ============================================================================

-- Votes table: one vote per user per poll
create table poll_votes (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  user_id text not null,
  option_name text not null,
  created_at timestamptz not null default now()
);

create unique index idx_poll_votes_user_poll on poll_votes(poll_id, user_id);
create index idx_poll_votes_poll_id on poll_votes(poll_id);

-- Comments table: users can comment after voting
create table poll_comments (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  user_id text not null,
  user_name text not null default 'Anonymous',
  user_avatar text,
  content text not null,
  option_name text,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

create index idx_poll_comments_poll_id on poll_comments(poll_id);
create index idx_poll_comments_created on poll_comments(created_at desc);

-- RLS
alter table poll_votes enable row level security;
alter table poll_comments enable row level security;

create policy "Public read votes" on poll_votes for select using (true);
create policy "Public read comments" on poll_comments for select using (true);
create policy "Service insert votes" on poll_votes for insert with check (true);
create policy "Service update votes" on poll_votes for update using (true);
create policy "Service delete votes" on poll_votes for delete using (true);
create policy "Service insert comments" on poll_comments for insert with check (true);
create policy "Service update comments" on poll_comments for update using (true);
create policy "Service delete comments" on poll_comments for delete using (true);

-- RPC for atomic like increment
create or replace function increment_comment_likes(comment_id bigint)
returns void as $$
begin
  update poll_comments set likes = likes + 1 where id = comment_id;
end;
$$ language plpgsql;
