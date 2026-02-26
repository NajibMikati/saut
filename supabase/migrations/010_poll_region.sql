-- Add region column to polls for geographic filtering
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New Query)
ALTER TABLE polls ADD COLUMN IF NOT EXISTS region text;
CREATE INDEX IF NOT EXISTS idx_polls_region ON polls(region);
