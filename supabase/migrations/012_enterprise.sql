-- Enterprise workspace tables
-- NOTE: polls.id is TEXT, so all FKs referencing polls use TEXT not UUID

-- Workspace
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  org_name TEXT NOT NULL,
  domain TEXT NOT NULL,
  country TEXT NOT NULL,
  secondary_regions TEXT[] DEFAULT '{}',
  logo_url TEXT,
  tier TEXT NOT NULL DEFAULT 'enterprise',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_workspaces_user ON workspaces(user_id);

-- Topics the workspace monitors
CREATE TABLE IF NOT EXISTS workspace_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  is_custom BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ws_topics_workspace ON workspace_topics(workspace_id);

-- Monitors — specific tracking queries
CREATE TABLE IF NOT EXISTS monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  platforms TEXT[] DEFAULT '{reddit,x,news,forums}',
  regions TEXT[] DEFAULT '{lebanon}',
  keywords TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_monitors_workspace ON monitors(workspace_id);

-- Link monitors to polls
CREATE TABLE IF NOT EXISTS monitor_polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id UUID REFERENCES monitors(id) ON DELETE CASCADE,
  poll_id TEXT REFERENCES polls(id) ON DELETE CASCADE,
  relevance_score FLOAT,
  added_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(monitor_id, poll_id)
);

-- Alerts configuration
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  monitor_id UUID REFERENCES monitors(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  threshold FLOAT,
  channel TEXT NOT NULL DEFAULT 'email',
  webhook_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_alerts_workspace ON alerts(workspace_id);

-- Alert events (log of triggered alerts)
CREATE TABLE IF NOT EXISTS alert_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES alerts(id) ON DELETE CASCADE,
  poll_id TEXT REFERENCES polls(id),
  triggered_at TIMESTAMPTZ DEFAULT now(),
  data JSONB,
  delivered BOOLEAN DEFAULT false
);

-- Enterprise watchlist (workspace-scoped)
CREATE TABLE IF NOT EXISTS enterprise_watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  poll_id TEXT REFERENCES polls(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(workspace_id, poll_id)
);
