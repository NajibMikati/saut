-- ============================================================================
-- SAUT — Seed MITAI workspace + link monitors to polls
-- Run AFTER 013_enterprise_v2.sql
-- ============================================================================

-- Create the MITAI workspace (skip if exists)
INSERT INTO workspaces (user_id, org_name, domain, country, secondary_regions, tier, created_at)
SELECT 'clerk-enterprise-user', 'Ministry of Technology & AI (MITAI)', 'government', 'Lebanon', ARRAY['Middle East', 'Diaspora'], 'enterprise', now()
WHERE NOT EXISTS (SELECT 1 FROM workspaces WHERE org_name LIKE '%MITAI%');

-- Seed monitors for the MITAI workspace
DO $$
DECLARE
  ws_id UUID;
BEGIN
  SELECT id INTO ws_id FROM workspaces WHERE org_name LIKE '%MITAI%' LIMIT 1;
  IF ws_id IS NULL THEN RAISE NOTICE 'No MITAI workspace found, skipping'; RETURN; END IF;

  -- Only seed if no monitors exist for this workspace
  IF EXISTS (SELECT 1 FROM monitors WHERE workspace_id = ws_id) THEN
    RAISE NOTICE 'Monitors already exist for MITAI workspace'; RETURN;
  END IF;

  PERFORM seed_mitai_monitors(ws_id);
  RAISE NOTICE 'Seeded MITAI monitors for workspace %', ws_id;
END $$;

-- Also link remaining polls (IMF, electricity, decentralization) that seed_mitai_monitors didn't cover
DO $$
DECLARE
  ws_id UUID;
  mon_trust UUID;
  mon_tech UUID;
  mon_digital UUID;
BEGIN
  SELECT id INTO ws_id FROM workspaces WHERE org_name LIKE '%MITAI%' LIMIT 1;
  IF ws_id IS NULL THEN RETURN; END IF;

  SELECT id INTO mon_trust FROM monitors WHERE workspace_id = ws_id AND title LIKE '%Trust%' LIMIT 1;
  SELECT id INTO mon_tech FROM monitors WHERE workspace_id = ws_id AND title LIKE '%Tech%' LIMIT 1;
  SELECT id INTO mon_digital FROM monitors WHERE workspace_id = ws_id AND title LIKE '%Digital%' LIMIT 1;

  -- Additional poll-monitor links
  IF mon_trust IS NOT NULL THEN
    INSERT INTO monitor_polls (monitor_id, poll_id, relevance_score)
    VALUES (mon_trust, 'imf-conditions-financial-reform', 0.8)
    ON CONFLICT DO NOTHING;

    INSERT INTO monitor_polls (monitor_id, poll_id, relevance_score)
    VALUES (mon_trust, 'decentralize-municipal-services', 0.7)
    ON CONFLICT DO NOTHING;
  END IF;

  IF mon_tech IS NOT NULL THEN
    INSERT INTO monitor_polls (monitor_id, poll_id, relevance_score)
    VALUES (mon_tech, 'digital-land-registry', 0.85)
    ON CONFLICT DO NOTHING;
  END IF;

  IF mon_digital IS NOT NULL THEN
    INSERT INTO monitor_polls (monitor_id, poll_id, relevance_score)
    VALUES (mon_digital, 'electricity-reform-progress', 0.9)
    ON CONFLICT DO NOTHING;

    INSERT INTO monitor_polls (monitor_id, poll_id, relevance_score)
    VALUES (mon_digital, 'decentralize-municipal-services', 0.8)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
