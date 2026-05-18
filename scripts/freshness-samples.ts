/**
 * One-shot script: prints sample polls that are HIDDEN vs LIVE after
 * a reconcile run, along with each one's last-voice date.
 *
 * Usage:  npx tsx scripts/freshness-samples.ts
 */

import { config } from 'dotenv'
import { createClient } from '@supabase/supabase-js'

config({ path: '.env.local' })

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
const sb = createClient(url, key)

async function main() {
  const { data: polls } = await sb
    .from('polls')
    .select('id, topic, is_live, created_at')
    .eq('status', 'active')

  if (!polls) return

  // Latest voice per poll
  const ids = polls.map((p) => p.id)
  const { data: voices } = await sb
    .from('poll_voices')
    .select('poll_id, created_at')
    .in('poll_id', ids)
    .order('created_at', { ascending: false })

  const lastVoice = new Map<string, string>()
  for (const v of voices ?? []) {
    if (!lastVoice.has(v.poll_id as string)) {
      lastVoice.set(v.poll_id as string, v.created_at as string)
    }
  }

  const fmt = (iso: string | null | undefined) =>
    iso ? new Date(iso).toISOString().slice(0, 10) : 'no voices ever'

  const hidden = polls
    .filter((p) => !p.is_live)
    .map((p) => ({
      id: p.id as string,
      topic: p.topic as string,
      created: fmt(p.created_at as string),
      lastVoice: fmt(lastVoice.get(p.id as string)),
    }))
    .sort((a, b) => a.lastVoice.localeCompare(b.lastVoice))

  const live = polls
    .filter((p) => p.is_live)
    .map((p) => ({
      id: p.id as string,
      topic: p.topic as string,
      created: fmt(p.created_at as string),
      lastVoice: fmt(lastVoice.get(p.id as string)),
    }))
    .sort((a, b) => b.lastVoice.localeCompare(a.lastVoice))

  console.log(`\n=== TOTAL: ${polls.length} active, ${hidden.length} hidden, ${live.length} live ===\n`)
  console.log(`--- 10 HIDDEN polls (id | topic | created | last voice) ---`)
  for (const p of hidden.slice(0, 10)) {
    console.log(`${p.id.padEnd(40)} | ${p.topic.slice(0, 60).padEnd(60)} | created ${p.created} | last voice ${p.lastVoice}`)
  }
  console.log(`\n--- 10 LIVE polls (most recently active first) ---`)
  for (const p of live.slice(0, 10)) {
    console.log(`${p.id.padEnd(40)} | ${p.topic.slice(0, 60).padEnd(60)} | created ${p.created} | last voice ${p.lastVoice}`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
