/**
 * Poll freshness reconciliation
 * ─────────────────────────────────────────────────────────────────────
 * A poll is FRESH when EITHER:
 *   - poll.created_at is within the last FRESH_POLL_GRACE_DAYS days
 *     (new polls get a grace period — no voices required yet), OR
 *   - The most recent voice for that poll has created_at within the
 *     last FRESH_VOICE_WINDOW_DAYS days.
 *
 * A poll is STALE when both:
 *   - poll.created_at is older than the grace window, AND
 *   - No voice on that poll has created_at within the voice window
 *     (zero-voice polls past grace are stale by definition).
 *
 * Reconciliation flips polls.is_live based on freshness. Nothing is
 * deleted; the data stays intact, and a poll becomes live again
 * automatically the moment a new voice arrives.
 */

import { createServiceClient } from '@/lib/supabase/server'

export const FRESH_POLL_GRACE_DAYS = 3
export const FRESH_VOICE_WINDOW_DAYS = 7

const DAY_MS = 86_400_000

export interface FreshnessResult {
  checked: number
  hidden: number
  unhidden: number
  hidden_ids: string[]
  unhidden_ids: string[]
}

export async function reconcilePollFreshness(): Promise<FreshnessResult> {
  const supabase = createServiceClient()
  const now = new Date()
  const graceCutoff = new Date(now.getTime() - FRESH_POLL_GRACE_DAYS * DAY_MS)
  const voiceCutoff = new Date(now.getTime() - FRESH_VOICE_WINDOW_DAYS * DAY_MS)

  const { data: polls, error: pollsErr } = await supabase
    .from('polls')
    .select('id, created_at, is_live')
    .eq('status', 'active')

  if (pollsErr || !polls) {
    throw pollsErr ?? new Error('No polls returned from query')
  }

  // Single voices query: every voice created after the cutoff. We
  // only care which poll_ids have ≥1 fresh voice, so just collect
  // the distinct ids. The limit is a safety cap — at ~20 voices per
  // poll per 7 days across a few hundred polls we expect well under
  // 10k rows. Bump if the pipeline scales.
  const { data: recentVoices, error: voicesErr } = await supabase
    .from('poll_voices')
    .select('poll_id')
    .gte('created_at', voiceCutoff.toISOString())
    .limit(50_000)

  if (voicesErr) throw voicesErr

  const freshFromVoices = new Set<string>()
  for (const v of recentVoices ?? []) freshFromVoices.add(v.poll_id as string)

  const toHide: string[] = []
  const toUnhide: string[] = []

  for (const poll of polls) {
    const pollIsYoung = new Date(poll.created_at as string) > graceCutoff
    const hasFreshVoice = freshFromVoices.has(poll.id as string)
    const shouldBeLive = pollIsYoung || hasFreshVoice

    if (shouldBeLive && !poll.is_live) {
      toUnhide.push(poll.id as string)
    } else if (!shouldBeLive && poll.is_live) {
      toHide.push(poll.id as string)
    }
  }

  // Batch updates — one statement per direction. PostgREST handles
  // arbitrary-length .in() lists, but if either side grows beyond a
  // few thousand we can chunk later.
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

  console.log(
    `[Freshness] Checked ${polls.length}, hid ${toHide.length}, un-hid ${toUnhide.length}`
  )

  return {
    checked: polls.length,
    hidden: toHide.length,
    unhidden: toUnhide.length,
    hidden_ids: toHide,
    unhidden_ids: toUnhide,
  }
}
