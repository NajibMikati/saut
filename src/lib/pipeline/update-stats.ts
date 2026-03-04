import { createServiceClient } from '@/lib/supabase/server'

export async function updatePollStats(pollIds: string[]) {
  const supabase = createServiceClient()

  for (const pollId of pollIds) {
    const { data: voices } = await supabase
      .from('poll_voices')
      .select('stance, engagement, content')
      .eq('poll_id', pollId)

    if (!voices || voices.length === 0) continue

    const { data: options } = await supabase
      .from('poll_options')
      .select('id, name')
      .eq('poll_id', pollId)

    if (!options || options.length === 0) continue

    const total = voices.length

    // Count stances
    const stanceCounts: Record<string, number> = {}
    for (const v of voices) stanceCounts[v.stance] = (stanceCounts[v.stance] ?? 0) + 1

    const supportive = stanceCounts['Supportive'] ?? 0
    const critical = stanceCounts['Critical'] ?? 0
    const neutral = stanceCounts['Neutral'] ?? 0
    const divided = stanceCounts['Divided'] ?? 0

    const overallSentiment = Math.round(
      (supportive * 80 + neutral * 50 + divided * 40 + critical * 20) / total,
    )

    // 24h delta
    const now = new Date()
    const h24 = new Date(now.getTime() - 24 * 3600_000)
    const h48 = new Date(now.getTime() - 48 * 3600_000)

    const { data: recent } = await supabase
      .from('poll_voices').select('stance')
      .eq('poll_id', pollId).gte('posted_at', h24.toISOString())
    const { data: prev } = await supabase
      .from('poll_voices').select('stance')
      .eq('poll_id', pollId).gte('posted_at', h48.toISOString()).lt('posted_at', h24.toISOString())

    const delta = +(sentimentOf(recent ?? []) - sentimentOf(prev ?? [])).toFixed(1)

    // Distribute percentages: supportive → option 0, critical → last, rest split middle
    for (let i = 0; i < options.length; i++) {
      let pct: number
      if (i === 0) pct = Math.round((supportive / total) * 100)
      else if (i === options.length - 1) pct = Math.round((critical / total) * 100)
      else pct = Math.round(((neutral + divided) / total) * 100 / Math.max(1, options.length - 2))

      await supabase.from('poll_options').update({
        percentage: pct,
        post_count: total,
        delta_24h: delta,
        sentiment_score: overallSentiment,
      }).eq('id', options[i]!.id)
    }

    // Snapshot trends
    const trendRows = options.map((opt, i) => ({
      poll_id: pollId,
      option_name: opt.name,
      percentage: i === 0
        ? Math.round((supportive / total) * 100)
        : i === options.length - 1
          ? Math.round((critical / total) * 100)
          : Math.round(((neutral + divided) / total) * 100 / Math.max(1, options.length - 2)),
      snapshot_at: now.toISOString(),
    }))

    await supabase.from('poll_trends').insert(trendRows)
  }
}

function sentimentOf(voices: { stance: string }[]): number {
  if (voices.length === 0) return 50
  const t = voices.length
  const s = voices.filter((v) => v.stance === 'Supportive').length
  const c = voices.filter((v) => v.stance === 'Critical').length
  const n = voices.filter((v) => v.stance === 'Neutral').length
  const d = voices.filter((v) => v.stance === 'Divided').length
  return Math.round((s * 80 + n * 50 + d * 40 + c * 20) / t)
}
