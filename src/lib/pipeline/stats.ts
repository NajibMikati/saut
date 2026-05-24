import { createServiceClient } from '@/lib/supabase/server'
import { writeSnapshotsIfChanged } from './snapshots'

function bestOptionMatch(voiceContent: string, optionNames: string[]): string | null {
  const text = voiceContent.toLowerCase()
  const scores = optionNames.map((name) => {
    const words = name
      .toLowerCase()
      .replace(/[—–\-,.''"()]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3)
    const hits = words.filter((w) => text.includes(w)).length
    return { name, score: words.length > 0 ? hits / words.length : 0 }
  })
  scores.sort((a, b) => b.score - a.score)
  if (scores[0] && scores[0].score > 0) return scores[0].name
  return null
}

export async function updatePollStats(pollIds: string[]) {
  const supabase = createServiceClient()

  for (const pid of pollIds) {
    const { data: voices } = await supabase
      .from('poll_voices')
      .select('stance,engagement,content')
      .eq('poll_id', pid)
    if (!voices?.length) continue

    const { data: opts } = await supabase
      .from('poll_options')
      .select('id,name')
      .eq('poll_id', pid)
    if (!opts?.length) continue

    const stanceCounts: Record<string, number> = {}
    for (const v of voices) {
      stanceCounts[v.stance] = (stanceCounts[v.stance] || 0) + 1
    }
    const s = stanceCounts['Supportive'] || 0
    const c = stanceCounts['Critical'] || 0
    const n = stanceCounts['Neutral'] || 0
    const d = stanceCounts['Divided'] || 0
    const totalVoices = voices.length

    const { data: votes } = await supabase
      .from('poll_votes')
      .select('option_name')
      .eq('poll_id', pid)

    const voteCounts: Record<string, number> = {}
    for (const v of votes ?? []) {
      voteCounts[v.option_name] = (voteCounts[v.option_name] || 0) + 1
    }

    const optionScores: Record<string, number> = {}
    const optionVoiceCounts: Record<string, number> = {}
    for (const opt of opts) {
      optionScores[opt.name] = voteCounts[opt.name] ?? 0
      optionVoiceCounts[opt.name] = 0
    }

    const optNames = opts.map(o => o.name)

    for (const v of voices) {
      const matchedName = bestOptionMatch(v.content, optNames)

      if (matchedName) {
        optionScores[matchedName] = (optionScores[matchedName] ?? 0) + 1
        optionVoiceCounts[matchedName] = (optionVoiceCounts[matchedName] ?? 0) + 1
      } else {
        const idx = v.stance === 'Supportive' ? 0
          : v.stance === 'Critical' ? opts.length - 1
          : Math.floor(opts.length / 2)
        const fallbackName = opts[Math.min(idx, opts.length - 1)]!.name
        optionScores[fallbackName] = (optionScores[fallbackName] ?? 0) + 1
        optionVoiceCounts[fallbackName] = (optionVoiceCounts[fallbackName] ?? 0) + 1
      }
    }

    const totalScore = Object.values(optionScores).reduce((a, b) => a + b, 0)

    const now = new Date()
    const h24 = new Date(now.getTime() - 86_400_000)
    const h48 = new Date(now.getTime() - 172_800_000)

    const { data: rec } = await supabase
      .from('poll_voices')
      .select('stance')
      .eq('poll_id', pid)
      .gte('posted_at', h24.toISOString())
    const { data: prev } = await supabase
      .from('poll_voices')
      .select('stance')
      .eq('poll_id', pid)
      .gte('posted_at', h48.toISOString())
      .lt('posted_at', h24.toISOString())
    const delta = +(calcSent(rec ?? []) - calcSent(prev ?? [])).toFixed(1)

    const sent = Math.round((s * 80 + n * 50 + d * 40 + c * 20) / totalVoices)

    for (const opt of opts) {
      const pct = totalScore > 0
        ? Math.round(((optionScores[opt.name] ?? 0) / totalScore) * 100)
        : Math.round(100 / opts.length)
      const optPosts = (optionVoiceCounts[opt.name] ?? 0) + (voteCounts[opt.name] ?? 0)

      await supabase
        .from('poll_options')
        .update({
          percentage: pct,
          post_count: optPosts,
          delta_24h: delta,
          sentiment_score: sent,
        })
        .eq('id', opt.id)
    }

    /* Snapshot is written via writeSnapshotsIfChanged below — it
     * reads the just-updated poll_options percentages and gates on
     * change detection. The old "always insert" pattern here is
     * what produced the flat-line trend graphs. */

    await supabase
      .from('polls')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', pid)
  }

  /* Write snapshots in one batched, change-gated pass after all
   * stats have been recomputed. Polls whose percentages didn't
   * actually move (or that have no voices yet) get skipped. */
  await writeSnapshotsIfChanged(supabase, pollIds)
}

function calcSent(v: { stance: string }[]): number {
  if (!v.length) return 50
  const t = v.length
  const s = v.filter((x) => x.stance === 'Supportive').length
  const c = v.filter((x) => x.stance === 'Critical').length
  const n = v.filter((x) => x.stance === 'Neutral').length
  const d = v.filter((x) => x.stance === 'Divided').length
  return Math.round((s * 80 + n * 50 + d * 40 + c * 20) / t)
}

/**
 * Snapshot current option percentages into poll_trends. Now delegates
 * to writeSnapshotsIfChanged so polls that haven't moved (or have no
 * voices yet) don't accumulate flat-line rows.
 *
 * Returns the number of polls for which a fresh snapshot row was
 * actually written — kept as the public contract so the engine's
 * log line "[B2C] Trend snapshot: N polls" still makes sense.
 */
export async function snapshotAllPollTrends(
  pollIds?: string[],
): Promise<number> {
  const supabase = createServiceClient()

  let ids = pollIds
  if (!ids?.length) {
    const { data } = await supabase
      .from('polls')
      .select('id')
      .eq('is_live', true)
      .eq('status', 'active')
    ids = (data ?? []).map(p => p.id)
  }
  if (!ids.length) return 0

  return writeSnapshotsIfChanged(supabase, ids)
}
