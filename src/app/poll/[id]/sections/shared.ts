import { cache } from 'react'
import { getTrends } from '@/lib/poll-store'
import { getSeedTrends } from '@/lib/seed'
import { getCachedPollContext, type PollContext } from '@/lib/events'
import type { PollOption, PollTrend } from '@/types'

/**
 * Per-request memoized trend loader. The same series is needed by the
 * Overview chart and the Insights tab; React `cache()` dedupes them inside
 * a single render so we only hit the DB once even though the loader is
 * called from two separate Suspense boundaries.
 *
 * The deterministic-trend fallback preserves UX for polls with too few
 * snapshots — the chart still draws a plausible line instead of going
 * blank, exactly mirroring the previous page-level behavior.
 */
export const loadTrendsForChart = cache(
  async (
    pollId: string,
    options: PollOption[],
    createdAt: string,
  ): Promise<PollTrend[]> => {
    const seed = getSeedTrends(pollId)
    if (seed.length > 0) return seed
    const db = await getTrends(pollId)
    if (db.length > 2) return db
    return generateDeterministicTrends(pollId, options, createdAt)
  },
)

export const loadPollContext = cache(
  async (
    pollId: string,
    topic: string,
    category: string,
    sourcesJson: string,
    fingerprint: string,
  ): Promise<PollContext> => {
    return getCachedPollContext(pollId, topic, category, sourcesJson, fingerprint)
  },
)

function generateDeterministicTrends(
  pollId: string,
  options: PollOption[],
  createdAt: string,
): PollTrend[] {
  const trends: PollTrend[] = []
  const start = new Date(createdAt).getTime()
  const now = Date.now()
  const hourMs = 3_600_000
  const hours = Math.min(48, Math.ceil((now - start) / hourMs))

  function seededJitter(optName: string, i: number): number {
    let h = 0
    for (let c = 0; c < optName.length; c++) h = ((h << 5) - h + optName.charCodeAt(c)) | 0
    h = ((h << 5) - h + i) | 0
    return (((h & 0x7fffffff) % 1000) / 1000 - 0.5) * 6
  }

  for (let i = 0; i <= hours; i++) {
    const ts = new Date(start + i * hourMs).toISOString()
    for (const opt of options) {
      const jitter = seededJitter(opt.name, i)
      const progress = i / Math.max(hours, 1)
      trends.push({
        poll_id: pollId,
        option_name: opt.name,
        percentage: Math.max(1, Math.min(99, opt.percentage + jitter * (1 - progress))),
        snapshot_at: ts,
      })
    }
  }
  return trends
}
