create table if not exists poll_watchlist (
  id         bigint generated always as identity primary key,
  user_id    text not null,
  poll_id    uuid not null references polls(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, poll_id)
);

create index if not exists idx_watchlist_user on poll_watchlist(user_id);
create index if not exists idx_watchlist_poll on poll_watchlist(poll_id);
