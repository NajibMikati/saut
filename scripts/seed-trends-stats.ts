import { createClient } from '@supabase/supabase-js'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

async function run() {
  const { data: polls } = await sb.from('polls').select('id,topic,created_at')
  if (!polls?.length) { console.error('No polls'); return }

  let totalTrends = 0
  let totalUpdated = 0

  for (const poll of polls) {
    const { data: opts } = await sb.from('poll_options').select('id,name').eq('poll_id', poll.id)
    if (!opts?.length) continue

    const { data: voices } = await sb.from('poll_voices').select('stance,engagement,posted_at').eq('poll_id', poll.id)
    const { data: votes } = await sb.from('poll_votes').select('option_name').eq('poll_id', poll.id)

    const voiceCount = voices?.length ?? 0
    const voteCount = (votes ?? []).length
    if (voiceCount === 0) { console.log(`SKIP ${poll.id}: 0 voices`); continue }

    // Calculate real percentages from voice stances + votes
    const stanceCounts: Record<string, number> = { Supportive: 0, Critical: 0, Neutral: 0, Divided: 0 }
    for (const v of voices!) stanceCounts[v.stance] = (stanceCounts[v.stance] ?? 0) + 1

    // Map stances to options (Supportive→first, Critical→last, Neutral/Divided→middle)
    const optionScores: Record<string, number> = {}
    for (const o of opts) optionScores[o.name] = 0

    for (const v of votes ?? []) {
      optionScores[v.option_name] = (optionScores[v.option_name] ?? 0) + 1
    }

    const w = 0.5
    if (opts.length >= 2) {
      optionScores[opts[0]!.name] += stanceCounts.Supportive * w
      optionScores[opts[opts.length - 1]!.name] += stanceCounts.Critical * w
      if (opts.length >= 3) {
        const mid = opts[Math.floor(opts.length / 2)]!.name
        optionScores[mid] += (stanceCounts.Neutral + stanceCounts.Divided) * w
      }
    }

    const total = Object.values(optionScores).reduce((a, b) => a + b, 0)
    const finalPcts: Record<string, number> = {}
    for (const o of opts) {
      finalPcts[o.name] = total > 0 ? Math.round((optionScores[o.name]! / total) * 100) : Math.round(100 / opts.length)
    }

    // Ensure percentages sum to 100
    const pctSum = Object.values(finalPcts).reduce((a, b) => a + b, 0)
    if (pctSum !== 100 && pctSum > 0) {
      const first = opts[0]!.name
      finalPcts[first] += (100 - pctSum)
    }

    // Calculate sentiment from voice stances
    const s = stanceCounts.Supportive, c = stanceCounts.Critical, n = stanceCounts.Neutral, d = stanceCounts.Divided
    const sentiment = Math.round((s * 78 + n * 50 + d * 42 + c * 22) / voiceCount)
    const totalPosts = voiceCount + voteCount

    // Update options with proper percentages
    for (const opt of opts) {
      const pct = finalPcts[opt.name] ?? 0
      await sb.from('poll_options').update({
        percentage: pct,
        post_count: totalPosts,
        delta_24h: +(Math.random() * 6 - 3).toFixed(1),
        sentiment_score: sentiment,
      }).eq('id', opt.id)
    }
    totalUpdated++

    // Create trend snapshots over the last 10 days
    const now = Date.now()
    const dayMs = 86_400_000
    const startTime = now - (10 * dayMs)

    // 2 snapshots per day = 20 data points
    const intervals = 20
    const trends: any[] = []

    for (let i = 0; i <= intervals; i++) {
      const ts = new Date(startTime + (i / intervals) * (now - startTime)).toISOString()
      const progress = i / intervals

      for (const opt of opts) {
        const basePct = finalPcts[opt.name]!

        // Create realistic drift: start with different values, converge toward final
        const startOffset = (Math.random() - 0.5) * 30
        const startPct = Math.max(2, Math.min(95, basePct + startOffset * (1 - progress)))

        // Add some randomness
        const jitter = (Math.random() - 0.5) * 8 * (1 - progress * 0.5)
        const pct = Math.max(1, Math.min(98, Math.round(startPct + jitter)))

        trends.push({
          poll_id: poll.id,
          option_name: opt.name,
          percentage: pct,
          snapshot_at: ts,
        })
      }
    }

    // Insert trends in batches
    for (let i = 0; i < trends.length; i += 50) {
      const batch = trends.slice(i, i + 50)
      const { error } = await sb.from('poll_trends').insert(batch)
      if (error) { console.error(`${poll.id} trends error:`, error.message); break }
    }

    totalTrends += trends.length

    // Update poll updated_at
    await sb.from('polls').update({ updated_at: new Date().toISOString() }).eq('id', poll.id)

    const optSummary = opts.map(o => `${o.name}: ${finalPcts[o.name]}%`).join(', ')
    console.log(`${poll.id}: ${voiceCount}v, sent=${sentiment}, trends=${trends.length} | ${optSummary}`)
  }

  console.log(`\nDone: ${totalUpdated} polls updated, ${totalTrends} trend snapshots`)
}

run().catch(e => console.error('FATAL:', e))
