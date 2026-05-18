// Snapshot voice density across the live poll set.
// Run with: npx tsx scripts/voice-density-snapshot.ts
import * as dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config({ path: '.env.local' })

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(url, key)

async function main() {
  const { data: polls, error } = await supabase
    .from('polls')
    .select('id,topic')
    .eq('is_live', true)
    .eq('status', 'active')
  if (error || !polls) {
    console.error('polls query failed:', error)
    process.exit(1)
  }
  const ids = polls.map((p) => p.id)
  const { data: voices } = await supabase
    .from('poll_voices')
    .select('poll_id')
    .in('poll_id', ids)
    .limit(100_000)

  const counts = new Map<string, number>()
  for (const v of voices ?? []) {
    counts.set(v.poll_id as string, (counts.get(v.poll_id as string) ?? 0) + 1)
  }

  const ranges = { '0-49': 0, '50-99': 0, '100-149': 0, '150-199': 0, '200+': 0 }
  const totals = { polls: polls.length, voices: 0 }
  const rows: { id: string; topic: string; n: number }[] = []
  for (const p of polls) {
    const n = counts.get(p.id) ?? 0
    totals.voices += n
    rows.push({ id: p.id, topic: p.topic as string, n })
    if (n < 50) ranges['0-49']++
    else if (n < 100) ranges['50-99']++
    else if (n < 150) ranges['100-149']++
    else if (n < 200) ranges['150-199']++
    else ranges['200+']++
  }

  rows.sort((a, b) => a.n - b.n)

  console.log(`Live polls: ${totals.polls}`)
  console.log(`Total voices on live polls: ${totals.voices}`)
  console.log(`Avg voices/poll: ${(totals.voices / Math.max(totals.polls, 1)).toFixed(1)}`)
  console.log(`Density histogram: ${JSON.stringify(ranges)}`)
  console.log('\nBottom 10 (most under-served):')
  for (const r of rows.slice(0, 10)) {
    console.log(`  ${r.n.toString().padStart(4)}  ${r.id}  —  ${r.topic.slice(0, 80)}`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
