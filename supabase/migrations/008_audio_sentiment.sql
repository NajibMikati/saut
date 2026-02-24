-- ============================================================================
-- SAUT — Poll Audio Sentiment (AssemblyAI transcription results)
-- Pro-only: Auto-analyzed audio/video sentiment per poll topic
-- ============================================================================

create table poll_audio_sentiment (
  id bigint generated always as identity primary key,
  poll_id text not null references polls(id) on delete cascade,
  transcript_id text not null unique,
  source_url text not null,
  source_title text,
  platform text not null default 'youtube',
  status text not null default 'processing',
  overall_sentiment text,
  positive_pct real default 0,
  negative_pct real default 0,
  neutral_pct real default 0,
  segment_count integer default 0,
  segments jsonb default '[]',
  transcript_preview text,
  duration_seconds integer,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index idx_audio_sentiment_poll_id on poll_audio_sentiment(poll_id);
create index idx_audio_sentiment_status on poll_audio_sentiment(status);

alter table poll_audio_sentiment enable row level security;

create policy "Public read audio sentiment" on poll_audio_sentiment for select using (true);
create policy "Service insert audio sentiment" on poll_audio_sentiment for insert with check (true);
create policy "Service update audio sentiment" on poll_audio_sentiment for update using (true);
