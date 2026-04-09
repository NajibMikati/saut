-- ============================================================================
-- SAUT — Vote deduplication: IP hash + browser fingerprint
-- ============================================================================

alter table poll_votes add column if not exists ip_hash text;
alter table poll_votes add column if not exists fingerprint text;

create index if not exists idx_poll_votes_ip on poll_votes(poll_id, ip_hash) where ip_hash is not null;
create index if not exists idx_poll_votes_fp on poll_votes(poll_id, fingerprint) where fingerprint is not null;
