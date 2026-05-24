/**
 * Trend snapshot cleanup
 * ──────────────────────────────────────────────────────────────────
 * Walks every live poll's `poll_trends` history and deletes redundant
 * flat-line snapshots, keeping only the points that actually carry
 * information for the chart.
 *
 * For each (poll, option) series sorted ascending by snapshot_at,
 * a snapshot row is KEPT iff one of these is true:
 *
 *   1. It's the very first snapshot for that series.
 *   2. It's the very last snapshot for that series.
 *   3. Its percentage differs from the previous KEPT snapshot by
 *      ≥ EPSILON_PCT (a real change point).
 *   4. It's the snapshot immediately BEFORE a change point — so the
 *      flat segment has both endpoints and the chart draws a clean
 *      step from "long flat" → "sudden jump" rather than a smooth
 *      slope spanning the entire flat period.
 *   5. The gap between it and the previous KEPT snapshot would
 *      otherwise exceed MAX_FLAT_GAP_MS — keep an anchor so the
 *      chart's date axis still has a point to land on.
 *
 * Everything else is deleted in batched DELETEs (Supabase has no
 * native bulk delete by composite key, so we go per-id).
 *
 * Idempotent: running it twice is a no-op the second time. Safe to
 * call from production. Gated by ADMIN_SECRET like our other admin
 * routes.
 *
 * Returns a per-poll breakdown so the user can see exactly how much
 * trend-table noise was removed.
 */

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const maxDuration = 300 /* 5 minutes — full table walk */

const EPSILON_PCT = 0.5
const MAX_FLAT_GAP_MS = 6 * 60 * 60_000

interface SnapshotRow {
  id: string | number
  poll_id: string
  option_name: string
  percentage: number | null
  snapshot_at: string
}

interface PollResult {
  poll_id: string
  topic?: string
  before: number
  kept: number
  deleted: number
}

export async function POST(req: Request) {
  const secret = req.headers.get('x-admin-secret')
  if (!process.env.ADMIN_SECRET) {
    return NextResponse.json(
      { error: 'ADMIN_SECRET not configured on server' },
      { status: 500 },
    )
  }
  if (secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  /* Optional ?dryRun=1 lets us preview before wiping anything. */
  const url = new URL(req.url)
  const dryRun = url.searchParams.get('dryRun') === '1'
  /* Optional ?pollId=... narrows the cleanup to one poll for testing. */
  const onlyPollId = url.searchParams.get('pollId') ?? undefined
  /* Optional ?trimPreVoice=1 also deletes snapshots taken before the
   * poll's first real voice. Those rows are seed-state noise — the
   * 50/50 default before any real data arrived — and showing them
   * makes the chart's lead-in look like a meaningless flat line. */
  const trimPreVoice = url.searchParams.get('trimPreVoice') === '1'

  const supabase = createServiceClient()
  const startedAt = Date.now()

  /* 1. List polls in scope. We restrict to live+active by default
   * because hidden polls don't render charts and the noise there
   * doesn't matter. Pass ?all=1 to include everything. */
  const includeAll = url.searchParams.get('all') === '1'
  let pollsQuery = supabase
    .from('polls')
    .select('id, topic, is_live, status')
  if (!includeAll) {
    pollsQuery = pollsQuery.eq('is_live', true).eq('status', 'active')
  }
  if (onlyPollId) {
    pollsQuery = pollsQuery.eq('id', onlyPollId)
  }
  const { data: pollsRaw, error: pollsErr } = await pollsQuery
  if (pollsErr) {
    return NextResponse.json({ ok: false, error: pollsErr.message }, { status: 500 })
  }
  const polls = (pollsRaw ?? []) as { id: string; topic: string }[]

  const perPoll: PollResult[] = []
  let totalBefore = 0
  let totalDeleted = 0
  let totalPreVoiceTrimmed = 0

  for (const poll of polls) {
    /* 2. Pull the entire trend history for this poll. PostgREST has
     * a 1000-row default cap that silently overrides .limit() —
     * the only way around it is .range() pagination. We fetch in
     * 1000-row pages until exhausted. Without this we were cleaning
     * only the oldest 1000 rows of polls that had thousands. */
    const PAGE = 1000
    let rows: SnapshotRow[] = []
    let pageStart = 0
    while (true) {
      const { data: page, error: pageErr } = await supabase
        .from('poll_trends')
        .select('id, poll_id, option_name, percentage, snapshot_at')
        .eq('poll_id', poll.id)
        .order('snapshot_at', { ascending: true })
        .range(pageStart, pageStart + PAGE - 1)

      if (pageErr) {
        perPoll.push({ poll_id: poll.id, topic: poll.topic, before: 0, kept: 0, deleted: 0 })
        break
      }
      if (!page || page.length === 0) break
      rows = rows.concat(page as SnapshotRow[])
      if (page.length < PAGE) break
      pageStart += PAGE
      /* Safety cap to prevent runaway loops on a corrupted table. */
      if (pageStart > 200_000) break
    }

    if (rows.length === 0) {
      continue
    }

    totalBefore += rows.length

    /* 2b. Trim pre-voice snapshots if requested. We grab the earliest
     * voice for this poll — anything earlier than that is seed-state
     * 50/50 noise from before real data started arriving. Trim with
     * a small backward grace (10 minutes) so the snapshot taken
     * right before the first voice — which is the "before" anchor
     * point — is preserved. */
    if (trimPreVoice) {
      const { data: firstVoice } = await supabase
        .from('poll_voices')
        .select('posted_at')
        .eq('poll_id', poll.id)
        .order('posted_at', { ascending: true })
        .limit(1)
      const firstVoiceAt = firstVoice && firstVoice.length > 0
        ? +new Date(firstVoice[0]!.posted_at as string)
        : null

      if (firstVoiceAt !== null) {
        const cutoff = firstVoiceAt - 10 * 60_000 /* 10-minute grace */
        const preVoiceIds: (string | number)[] = []
        const survivors: SnapshotRow[] = []
        for (const r of rows) {
          if (+new Date(r.snapshot_at) < cutoff) {
            preVoiceIds.push(r.id)
          } else {
            survivors.push(r)
          }
        }
        if (!dryRun && preVoiceIds.length > 0) {
          const BATCH = 500
          for (let i = 0; i < preVoiceIds.length; i += BATCH) {
            const slice = preVoiceIds.slice(i, i + BATCH)
            await supabase.from('poll_trends').delete().in('id', slice)
          }
        }
        totalPreVoiceTrimmed += preVoiceIds.length
        totalDeleted += preVoiceIds.length
        rows = survivors
      }
    }

    /* 3. Group by option_name so each series is processed in time
     * order with its own change-detection state. */
    const byOption = new Map<string, SnapshotRow[]>()
    for (const r of rows) {
      const arr = byOption.get(r.option_name) ?? []
      arr.push(r)
      byOption.set(r.option_name, arr)
    }

    /* 4. For each option series, walk the points and decide what
     * to keep. We mark by a Set<id> for fast lookup. */
    const keepIds = new Set<string | number>()

    for (const [, series] of byOption) {
      if (series.length === 0) continue
      /* always keep first */
      keepIds.add(series[0]!.id)
      let lastKept = series[0]!
      let lastKeptIdx = 0

      for (let i = 1; i < series.length; i++) {
        const cur = series[i]!
        const prev = series[i - 1]!
        const lastPct = lastKept.percentage ?? 0
        const curPct = cur.percentage ?? 0
        const moved = Math.abs(curPct - lastPct) >= EPSILON_PCT
        const aged =
          +new Date(cur.snapshot_at) - +new Date(lastKept.snapshot_at) >= MAX_FLAT_GAP_MS

        if (moved) {
          /* Keep the snapshot right BEFORE the change too — it's
           * the closing endpoint of the flat run, which the chart
           * needs to draw a sharp step instead of a smooth slope. */
          if (lastKeptIdx !== i - 1) {
            keepIds.add(prev.id)
          }
          keepIds.add(cur.id)
          lastKept = cur
          lastKeptIdx = i
          continue
        }

        if (aged) {
          keepIds.add(cur.id)
          lastKept = cur
          lastKeptIdx = i
        }
      }

      /* always keep last */
      const last = series[series.length - 1]!
      keepIds.add(last.id)
    }

    const deleteIds: (string | number)[] = []
    for (const r of rows) {
      if (!keepIds.has(r.id)) deleteIds.push(r.id)
    }

    /* 5. Delete in batches of 500 (PostgREST has practical IN()
     * size limits and we don't want to hit them). */
    if (!dryRun && deleteIds.length > 0) {
      const BATCH = 500
      for (let i = 0; i < deleteIds.length; i += BATCH) {
        const slice = deleteIds.slice(i, i + BATCH)
        const { error: delErr } = await supabase
          .from('poll_trends')
          .delete()
          .in('id', slice)
        if (delErr) {
          return NextResponse.json(
            {
              ok: false,
              error: `delete failed for poll ${poll.id}: ${delErr.message}`,
              partial: { totalBefore, totalDeleted, perPoll },
            },
            { status: 500 },
          )
        }
      }
    }

    totalDeleted += deleteIds.length
    perPoll.push({
      poll_id: poll.id,
      topic: poll.topic,
      before: rows.length,
      kept: rows.length - deleteIds.length,
      deleted: deleteIds.length,
    })
  }

  /* Sort highest-deletion-count first so the user can spot the
   * worst offenders at a glance. */
  perPoll.sort((a, b) => b.deleted - a.deleted)

  return NextResponse.json({
    ok: true,
    dryRun,
    trimPreVoice,
    polls_processed: polls.length,
    total_rows_before: totalBefore,
    total_rows_deleted: totalDeleted,
    total_pre_voice_trimmed: totalPreVoiceTrimmed,
    total_rows_after: totalBefore - totalDeleted,
    duration_ms: Date.now() - startedAt,
    polls: perPoll.slice(0, 50), /* cap response size */
  })
}
