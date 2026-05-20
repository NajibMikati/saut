/**
 * Poll freshness reconciliation
 * ─────────────────────────────────────────────────────────────────────
 * A poll is HIDDEN (is_live = false) if ANY of these rules fire:
 *
 *   (i)   No voice in the last FRESH_VOICE_WINDOW_DAYS days (the
 *         original rule — past the grace window, you must have at
 *         least one fresh voice).
 *   (ii)  The most recent voice predates the HARD_CUTOFF_DATE — any
 *         poll whose only activity is from before the cutoff is
 *         legacy data and should not appear on the homepage.
 *   (iii) The chart is FLAT: the last 20 trend snapshots span at
 *         least FLAT_CHART_DAYS, and the max absolute delta on any
 *         option across those snapshots is < FLAT_DELTA_THRESHOLD
 *         percent. Charts that haven't moved are dead conversations,
 *         independent of whether voices technically arrived.
 *   (iv)  Status is 'expired' or 'closed' — explicit end-of-life.
 *
 * Newly created polls get a FRESH_POLL_GRACE_DAYS grace period;
 * rules (i) and (iii) are bypassed for them, but (ii) and (iv) still
 * apply (we don't grant grace to legacy or closed polls).
 *
 * Nothing is deleted. is_live flips only. A poll automatically
 * un-hides the moment fresh voices arrive on it after a cutoff.
 */

import { createServiceClient } from '@/lib/supabase/server'

export const FRESH_POLL_GRACE_DAYS = 3
export const FRESH_VOICE_WINDOW_DAYS = 7
export const HARD_CUTOFF_DATE = new Date('2026-05-01T00:00:00Z')
export const FLAT_CHART_DAYS = 10
export const FLAT_DELTA_THRESHOLD = 0.5
export const FLAT_CHART_SNAPSHOT_WINDOW = 20

const DAY_MS = 86_400_000

export interface FreshnessByReason {
  no_recent_voice: number
  pre_cutoff: number
  flat_chart: number
  expired_status: number
}

export interface FreshnessResult {
  checked: number
  hidden: number
  unhidden: number
  hidden_ids: string[]
  unhidden_ids: string[]
  hidden_by_reason: FreshnessByReason
}

interface PollRow {
  id: string
  created_at: string
  is_live: boolean
  status: string
}

interface VoiceRow {
  poll_id: string
  created_at: string
}

interface TrendRow {
  poll_id: string
  option_name: string
  percentage: number | null
  snapshot_at: string
}

export async function reconcilePollFreshness(): Promise<FreshnessResult> {
  const supabase = createServiceClient()
  const now = new Date()
  const graceCutoff = new Date(now.getTime() - FRESH_POLL_GRACE_DAYS * DAY_MS)
  const voiceCutoff = new Date(now.getTime() - FRESH_VOICE_WINDOW_DAYS * DAY_MS)

  // Pull every poll the system knows about that ISN'T deleted — we
  // need to consider already-hidden polls so we can un-hide on a fresh
  // voice arrival.
  const { data: pollsData, error: pollsErr } = await supabase
    .from('polls')
    .select('id, created_at, is_live, status')

  if (pollsErr || !pollsData) {
    throw pollsErr ?? new Error('No polls returned from query')
  }
  const polls = pollsData as PollRow[]

  // We only consider polls with status 'active' or 'expired'/'closed'
  // for any work. Status filtering happens per-rule below.
  const considerable = polls.filter(
    (p) => ['active', 'expired', 'closed'].includes(p.status)
  )
  const considerableIds = considerable.map((p) => p.id)

  // Single voices query: every voice created after the cutoff. Used
  // to satisfy rule (i). 50k cap is a safety upper bound.
  const { data: recentVoicesRaw, error: voicesErr } = await supabase
    .from('poll_voices')
    .select('poll_id, created_at')
    .gte('created_at', voiceCutoff.toISOString())
    .limit(50_000)

  if (voicesErr) throw voicesErr
  const recentVoices = (recentVoicesRaw ?? []) as VoiceRow[]
  const freshFromVoices = new Set<string>()
  for (const v of recentVoices) freshFromVoices.add(v.poll_id)

  // For rule (ii) we need each poll's MOST RECENT voice timestamp. We
  // pull the latest voice per poll using a tighter query. To avoid
  // an N+1 we pull every voice's created_at for the considerable set
  // and reduce to a max-per-poll map in memory. We cap at 200k since
  // we may have many historical voices; if we ever blow this cap we
  // can move to a server-side aggregation.
  const latestVoiceAt = new Map<string, number>()
  if (considerableIds.length > 0) {
    const { data: allVoicesRaw } = await supabase
      .from('poll_voices')
      .select('poll_id, created_at')
      .in('poll_id', considerableIds)
      .limit(200_000)
    for (const v of (allVoicesRaw ?? []) as VoiceRow[]) {
      const t = new Date(v.created_at).getTime()
      const cur = latestVoiceAt.get(v.poll_id)
      if (cur === undefined || t > cur) latestVoiceAt.set(v.poll_id, t)
    }
  }

  // For rule (iii) we need the last FLAT_CHART_SNAPSHOT_WINDOW trend
  // snapshots per poll. To stay below the row cap we fetch each poll's
  // recent snapshots individually but cap per request. Wrap in a
  // bounded concurrency loop so we don't open hundreds of connections.
  const trendByPoll = new Map<string, TrendRow[]>()
  const TREND_CONCURRENCY = 8
  let trendIdx = 0
  async function trendWorker() {
    while (trendIdx < considerableIds.length) {
      const i = trendIdx++
      const pid = considerableIds[i]!
      const { data: rows } = await supabase
        .from('poll_trends')
        .select('poll_id, option_name, percentage, snapshot_at')
        .eq('poll_id', pid)
        .order('snapshot_at', { ascending: false })
        .limit(FLAT_CHART_SNAPSHOT_WINDOW)
      if (rows) trendByPoll.set(pid, rows as TrendRow[])
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(TREND_CONCURRENCY, considerableIds.length) }, trendWorker)
  )

  function isFlatChart(pollId: string): boolean {
    const rows = trendByPoll.get(pollId) ?? []
    if (rows.length < FLAT_CHART_SNAPSHOT_WINDOW) return false
    const sortedAsc = [...rows].sort(
      (a, b) => +new Date(a.snapshot_at) - +new Date(b.snapshot_at)
    )
    const firstAt = +new Date(sortedAsc[0]!.snapshot_at)
    const lastAt = +new Date(sortedAsc[sortedAsc.length - 1]!.snapshot_at)
    const spanDays = (lastAt - firstAt) / DAY_MS
    if (spanDays < FLAT_CHART_DAYS) return false

    const byOption = new Map<string, number[]>()
    for (const r of sortedAsc) {
      if (r.percentage == null) continue
      const arr = byOption.get(r.option_name) ?? []
      arr.push(r.percentage)
      byOption.set(r.option_name, arr)
    }
    if (byOption.size === 0) return false

    let maxDelta = 0
    for (const series of byOption.values()) {
      if (series.length < 2) continue
      const min = Math.min(...series)
      const max = Math.max(...series)
      const delta = max - min
      if (delta > maxDelta) maxDelta = delta
    }
    return maxDelta < FLAT_DELTA_THRESHOLD
  }

  const toHide: string[] = []
  const toUnhide: string[] = []
  const reasonsForPoll = new Map<string, string>()

  for (const poll of considerable) {
    const pollIsYoung = new Date(poll.created_at) > graceCutoff
    const lastVoiceMs = latestVoiceAt.get(poll.id)
    const lastVoiceDate = lastVoiceMs ? new Date(lastVoiceMs) : null
    const hasFreshVoice = freshFromVoices.has(poll.id)

    // (iv) Explicit end-of-life trumps everything.
    if (poll.status === 'expired' || poll.status === 'closed') {
      if (poll.is_live) {
        toHide.push(poll.id)
        reasonsForPoll.set(poll.id, 'expired_status')
      }
      continue
    }

    // (ii) Hard cutoff applies even to young polls — a brand-new poll
    // shouldn't have only pre-cutoff voices, but if it does, hide it.
    const onlyHasPreCutoffVoices = lastVoiceDate != null && lastVoiceDate < HARD_CUTOFF_DATE
    if (onlyHasPreCutoffVoices) {
      if (poll.is_live) {
        toHide.push(poll.id)
        reasonsForPoll.set(poll.id, 'pre_cutoff')
      }
      continue
    }

    // (iii) Flat chart over a long window. Skip if the poll is still
    // in its grace period (charts are flat by definition for newborn polls).
    if (!pollIsYoung && isFlatChart(poll.id)) {
      if (poll.is_live) {
        toHide.push(poll.id)
        reasonsForPoll.set(poll.id, 'flat_chart')
      }
      continue
    }

    // (i) Original rule.
    const shouldBeLive = pollIsYoung || hasFreshVoice
    if (shouldBeLive && !poll.is_live) {
      toUnhide.push(poll.id)
    } else if (!shouldBeLive && poll.is_live) {
      toHide.push(poll.id)
      reasonsForPoll.set(poll.id, 'no_recent_voice')
    }
  }

  if (toHide.length > 0) {
    const { error } = await supabase
      .from('polls')
      .update({ is_live: false })
      .in('id', toHide)
    if (error) throw error
  }
  if (toUnhide.length > 0) {
    const { error } = await supabase
      .from('polls')
      .update({ is_live: true })
      .in('id', toUnhide)
    if (error) throw error
  }

  const hidden_by_reason: FreshnessByReason = {
    no_recent_voice: 0,
    pre_cutoff: 0,
    flat_chart: 0,
    expired_status: 0,
  }
  for (const r of reasonsForPoll.values()) {
    if (r === 'no_recent_voice') hidden_by_reason.no_recent_voice++
    else if (r === 'pre_cutoff') hidden_by_reason.pre_cutoff++
    else if (r === 'flat_chart') hidden_by_reason.flat_chart++
    else if (r === 'expired_status') hidden_by_reason.expired_status++
  }

  console.log(
    `[Freshness] Hidden ${toHide.length}: no_voice=${hidden_by_reason.no_recent_voice} pre_cutoff=${hidden_by_reason.pre_cutoff} flat=${hidden_by_reason.flat_chart} expired=${hidden_by_reason.expired_status}`
  )
  console.log(
    `[Freshness] Checked ${considerable.length}, hid ${toHide.length}, un-hid ${toUnhide.length}`
  )

  return {
    checked: considerable.length,
    hidden: toHide.length,
    unhidden: toUnhide.length,
    hidden_ids: toHide,
    unhidden_ids: toUnhide,
    hidden_by_reason,
  }
}
