-- ============================================================================
-- SAUT — Initial Database Schema
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- TABLES
-- ============================================================================

CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id    TEXT UNIQUE NOT NULL,
  tier        TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'enterprise')),
  polls_today INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE polls (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'private')),
  is_live       BOOLEAN NOT NULL DEFAULT false,
  created_by    TEXT NOT NULL REFERENCES users(clerk_id),
  tier_required TEXT NOT NULL DEFAULT 'free' CHECK (tier_required IN ('free', 'pro', 'enterprise')),
  sources       TEXT[] NOT NULL DEFAULT ARRAY['reddit', 'x', 'youtube'],
  languages     TEXT[] NOT NULL DEFAULT ARRAY['en'],
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE poll_options (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id         UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  percentage      NUMERIC(5,2) NOT NULL DEFAULT 0,
  post_count      INTEGER NOT NULL DEFAULT 0,
  delta_24h       NUMERIC(5,2) NOT NULL DEFAULT 0,
  keywords        TEXT[] NOT NULL DEFAULT '{}',
  sentiment_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE poll_posts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id         UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_name     TEXT NOT NULL,
  platform        TEXT NOT NULL CHECK (platform IN ('reddit', 'x', 'youtube')),
  text            TEXT NOT NULL,
  author          TEXT NOT NULL DEFAULT '',
  engagement      INTEGER NOT NULL DEFAULT 0,
  url             TEXT NOT NULL DEFAULT '',
  language        TEXT NOT NULL DEFAULT 'en',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE poll_results (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id              UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  total_posts          INTEGER NOT NULL DEFAULT 0,
  bot_filter_pct       NUMERIC(5,2) NOT NULL DEFAULT 0,
  platform_breakdown   JSONB NOT NULL DEFAULT '{}',
  geo_breakdown        JSONB NOT NULL DEFAULT '{}',
  language_breakdown   JSONB NOT NULL DEFAULT '{}',
  last_updated         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE poll_trends (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id     UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_name TEXT NOT NULL,
  percentage  NUMERIC(5,2) NOT NULL,
  snapshot_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE keywords (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id     UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_name TEXT NOT NULL,
  keyword     TEXT NOT NULL,
  weight      NUMERIC(5,2) NOT NULL DEFAULT 0
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_polls_status_created ON polls(status, created_at DESC);
CREATE INDEX idx_polls_created_by ON polls(created_by);
CREATE INDEX idx_poll_options_poll_id ON poll_options(poll_id);
CREATE INDEX idx_poll_posts_poll_id ON poll_posts(poll_id);
CREATE INDEX idx_poll_posts_poll_option ON poll_posts(poll_id, option_name);
CREATE INDEX idx_poll_posts_created_at ON poll_posts(created_at DESC);
CREATE INDEX idx_poll_results_poll_id ON poll_results(poll_id);
CREATE INDEX idx_poll_trends_poll_id ON poll_trends(poll_id, snapshot_at DESC);
CREATE INDEX idx_keywords_poll_id ON keywords(poll_id, option_name);
CREATE INDEX idx_users_clerk_id ON users(clerk_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_trends ENABLE ROW LEVEL SECURITY;
ALTER TABLE keywords ENABLE ROW LEVEL SECURITY;

-- Users: can read/update own row only
CREATE POLICY users_select_own ON users
  FOR SELECT USING (clerk_id = auth.jwt() ->> 'sub');

CREATE POLICY users_update_own ON users
  FOR UPDATE USING (clerk_id = auth.jwt() ->> 'sub');

-- Polls: anyone authenticated can read public polls; owner can read private polls
CREATE POLICY polls_select_public ON polls
  FOR SELECT USING (
    status IN ('active', 'expired')
    OR created_by = auth.jwt() ->> 'sub'
  );

CREATE POLICY polls_insert_own ON polls
  FOR INSERT WITH CHECK (created_by = auth.jwt() ->> 'sub');

CREATE POLICY polls_update_own ON polls
  FOR UPDATE USING (created_by = auth.jwt() ->> 'sub');

-- Poll options: readable by all authenticated users; writable by service_role only
CREATE POLICY poll_options_select ON poll_options
  FOR SELECT USING (true);

CREATE POLICY poll_options_insert_service ON poll_options
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY poll_options_update_service ON poll_options
  FOR UPDATE USING (auth.role() = 'service_role');

-- Poll posts: readable by pro/enterprise users + service_role; writable by service_role
CREATE POLICY poll_posts_select ON poll_posts
  FOR SELECT USING (
    auth.role() = 'service_role'
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.clerk_id = auth.jwt() ->> 'sub'
      AND users.tier IN ('pro', 'enterprise')
    )
  );

CREATE POLICY poll_posts_insert_service ON poll_posts
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Poll results: readable by all; writable by service_role
CREATE POLICY poll_results_select ON poll_results
  FOR SELECT USING (true);

CREATE POLICY poll_results_insert_service ON poll_results
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

CREATE POLICY poll_results_update_service ON poll_results
  FOR UPDATE USING (auth.role() = 'service_role');

-- Poll trends: readable by all; writable by service_role
CREATE POLICY poll_trends_select ON poll_trends
  FOR SELECT USING (true);

CREATE POLICY poll_trends_insert_service ON poll_trends
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Keywords: readable by all; writable by service_role
CREATE POLICY keywords_select ON keywords
  FOR SELECT USING (true);

CREATE POLICY keywords_insert_service ON keywords
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Service role bypass for admin operations
CREATE POLICY users_service_all ON users
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY polls_service_all ON polls
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- TRIGGERS: auto-update updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_polls_updated_at
  BEFORE UPDATE ON polls
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_poll_options_updated_at
  BEFORE UPDATE ON poll_options
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
