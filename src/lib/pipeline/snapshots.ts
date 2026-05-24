/**
 * Trend snapshot writer with change detection.
 * ──────────────────────────────────────────────────────────────────────
 * Previously every code path that wrote to `poll_trends` did so
 * unconditionally — every pipeline run, every reconciliation pass.
 * For a poll sitting at 50/50 (no voices yet) for two weeks, that
 * produced ~170 identical snapshots. The trend chart then drew a
 * dead-flat line for the entire history, completely drowning out
 * any actual movement. Across all polls, this was system-wide noise.
 *
 * This module is the single source of truth for snapshot writes.
 * It applies two rules:
 *
 *   1. CHANGE: write a snapshot if any option's percentage has
 *      moved by ≥ EPSILON_PCT from the previous snapshot.
 *
 *   2. TIME ANCHOR: even when nothing has changed, write a snapshot
 *      if the last one is older than MAX_FLAT_GAP_MS — so flat
 *      periods still get a sparse trail of points to anchor the
 *      chart's date axis. Without this, a 30-day flat poll would
 *      have only a single point at the start.
 *
 * Anything that doesn't pass both rules is silently dropped. Net
 * effect: trend data shrinks dramatically (we expect ~10× fewer
 * rows on flat polls) and the chart actually conveys information.
 */

import type { SupabaseClient } from '@supabase/supabase-js'

/** A snapshot is "redundant" if every option moved less than this. */
const EPSILON_PCT = 0.5

/**
 * Even if nothing changed, force a snapshot when the previous one
 * is older than this. 6h gives ~4 flat-period anchors per day,
 * which is enough to draw a visible time progression on flat polls
 * without flooding the table.
 */
const MAX_FLAT_GAP_MS = 6 * 60 * 60_000

/**
 * Don't write any snapshot at all when a poll has zero voice
 * activity ever. The default 50/50 split before any voices arrive
 * isn't real data — it's seed/initial state. Once a single voice
 * lands the gate opens.
 */
const REQUIRE_VOICES_FOR_FIRST_SNAPSHOT = true

interface OptionPct {
  poll_id: string
  option_name: string
  percentage: number | null
}

interface LastSnapshot {
  poll_id: string
  option_name: string
  percentage: number | null
  snapshot_at: string
}

/**
 * Decide which polls need a fresh snapshot, then insert exactly the
 * rows that should land in the table. Idempotent and safe to call
 * concurrently with itself; worst case is one duplicate per race.
 *
 * @param supabase  Service-role Supabase client.
 * @param pollIds   Polls to consider. Empty list returns 0.
 * @returns         Number of polls for which we wrote new snapshot rows.
 */
export async function writeSnapshotsIfChanged(
  supabase: SupabaseClient,
  pollIds: string[],
): Promise<number> {
  if (pollIds.length === 0) return 0

  /* Fan-out fetch: current option percentages, last snapshot per
   * (poll, option), and (optionally) which polls have any voices.
   * We pull a 7-day window of recent snapshots since older ones
   * can't be the freshest anyway, and a smaller window keeps the
   * row count bounded for very active polls. */
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString()

  const [optsRes, snapsRes, voicesRes] = await Promise.all([
    supabase
      .from('poll_options')
      .select('poll_id, name, percentage')
      .in('poll_id', pollIds),
    supabase
      .from('poll_trends')
      .select('poll_id, option_name, percentage, snapshot_at')
      .in('poll_id', pollIds)
      .gte('snapshot_at', sevenDaysAgo)
      .order('snapshot_at', { ascending: false })
      .limit(50_000),
    REQUIRE_VOICES_FOR_FIRST_SNAPSHOT
      ? supabase
          .from('poll_voices')
          .select('poll_id')
          .in('poll_id', pollIds)
          .limit(100_000)
      : Promise.resolve({ data: null }),
  ])

  const opts = (optsRes.data ?? []) as { poll_id: string; name: string; percentage: number | null }[]
  const snaps = (snapsRes.data ?? []) as LastSnapshot[]
  const voicesData = (voicesRes.data ?? null) as { poll_id: string }[] | null

  /* Group current percentages by poll. */
  const currentByPoll = new Map<string, OptionPct[]>()
  for (const o of opts) {
    const arr = currentByPoll.get(o.poll_id) ?? []
    arr.push({ poll_id: o.poll_id, option_name: o.name, percentage: o.percentage })
    currentByPoll.set(o.poll_id, arr)
  }

  /* Build a lookup of LAST snapshot per (poll, option). The query
   * already comes back ordered desc by snapshot_at, so the first
   * occurrence we see for each key wins. */
  const lastByKey = new Map<string, LastSnapshot>()
  for (const s of snaps) {
    const key = `${s.poll_id}::${s.option_name}`
    if (!lastByKey.has(key)) lastByKey.set(key, s)
  }

  /* Polls that have ever recorded a voice. Used to gate first-time
   * snapshots so the seed 50/50 state isn't immortalized. */
  const pollsWithVoices = new Set<string>()
  if (voicesData) {
    for (const v of voicesData) pollsWithVoices.add(v.poll_id)
  }

  /* Decide which polls need a snapshot now. */
  const now = Date.now()
  const snapshotAt = new Date(now).toISOString()
  const rowsToInsert: { poll_id: string; option_name: string; percentage: number | null; snapshot_at: string }[] = []
  const pollsCounted = new Set<string>()

  for (const pollId of pollIds) {
    const current = currentByPoll.get(pollId)
    if (!current || current.length === 0) continue

    /* Compute whether this poll moved or aged past the gap.
     * Track the OLDEST per-option last-snapshot so we anchor flat
     * periods only after every option has gone stale. */
    let anyChanged = false
    let oldestLastAt = now
    let everSnapshotted = false

    for (const opt of current) {
      const last = lastByKey.get(`${pollId}::${opt.option_name}`)
      if (!last) continue
      everSnapshotted = true
      const lastAt = +new Date(last.snapshot_at)
      if (lastAt < oldestLastAt) oldestLastAt = lastAt
      const lastPct = last.percentage ?? 0
      const curPct = opt.percentage ?? 0
      if (Math.abs(curPct - lastPct) >= EPSILON_PCT) {
        anyChanged = true
      }
    }

    /* First-snapshot gating. If we've never written a snapshot for
     * this poll, only write one once a real voice has landed —
     * otherwise we'd permanently bake the seed 50/50 state into
     * the trend history. */
    if (!everSnapshotted) {
      if (REQUIRE_VOICES_FOR_FIRST_SNAPSHOT && !pollsWithVoices.has(pollId)) {
        continue
      }
      anyChanged = true /* first real snapshot — always write */
    }

    const aged = !everSnapshotted ? false : (now - oldestLastAt) >= MAX_FLAT_GAP_MS

    if (!anyChanged && !aged) continue

    /* Queue a row per option for this poll. */
    for (const opt of current) {
      rowsToInsert.push({
        poll_id: pollId,
        option_name: opt.option_name,
        percentage: opt.percentage,
        snapshot_at: snapshotAt,
      })
    }
    pollsCounted.add(pollId)
  }

  if (rowsToInsert.length === 0) return 0

  const { error } = await supabase.from('poll_trends').insert(rowsToInsert)
  if (error) {
    /* Surface to caller via console for cron logs. We don't throw
     * — the rest of the reconciliation/pipeline should keep running. */
    // eslint-disable-next-line no-console
    console.error('[snapshots] insert failed:', error.message)
    return 0
  }

  return pollsCounted.size
}
