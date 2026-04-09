-- ============================================================================
-- SAUT — RPC functions for efficient aggregation + RLS hardening
-- ============================================================================

-- Vote counts per option (replaces fetching all rows and counting in JS)
create or replace function get_vote_counts(p_poll_id text)
returns table(option_name text, cnt bigint)
language sql stable
as $$
  select option_name, count(*) as cnt
  from poll_votes
  where poll_id = p_poll_id
  group by option_name;
$$;

-- Voice metadata for homepage (count + latest per poll)
create or replace function get_voice_meta(p_poll_ids text[])
returns table(poll_id text, cnt bigint, latest timestamptz)
language sql stable
as $$
  select poll_id, count(*) as cnt, max(posted_at) as latest
  from poll_voices
  where poll_id = any(p_poll_ids)
  group by poll_id;
$$;

-- ============================================================================
-- RLS: Enable on enterprise tables if not already
-- ============================================================================

alter table if exists workspaces enable row level security;
alter table if exists workspace_topics enable row level security;
alter table if exists workspace_members enable row level security;
alter table if exists monitors enable row level security;
alter table if exists monitor_polls enable row level security;
alter table if exists alerts enable row level security;
alter table if exists alert_events enable row level security;
alter table if exists enterprise_watchlist enable row level security;
alter table if exists poll_watchlist enable row level security;

-- Service-role-only policies (drop + recreate to be idempotent)
do $$
declare
  tbl text;
begin
  for tbl in select unnest(array[
    'workspaces','workspace_topics','workspace_members','monitors',
    'monitor_polls','alerts','alert_events','enterprise_watchlist',
    'poll_watchlist'
  ]) loop
    if exists (select 1 from pg_tables where tablename = tbl) then
      execute format('drop policy if exists "service_role_all_%1$s" on %1$I', tbl);
      execute format(
        'create policy "service_role_all_%1$s" on %1$I for all using (true) with check (true)',
        tbl
      );
    end if;
  end loop;
end$$;
