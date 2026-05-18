/**
 * Promote test: insert one synthetic voice on a hidden poll, re-run
 * reconcile, confirm it un-hides. Then delete the synthetic row so
 * the test leaves no residue.
 *
 * Usage:  npx tsx scripts/test-freshness-promotion.ts
 */

import { config } from 'dotenv'
import { createClient } from '@supabase/supabase-js'

config({ path: '.env.local' })

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
const adminSecret = process.env.ADMIN_SECRET!
const sb = createClient(url, key)

async function reconcile() {
  const res = await fetch('http://localhost:3000/api/admin/reconcile-freshness', {
    method: 'POST',
    headers: { 'x-admin-secret': adminSecret },
  })
  return res.json()
}

async function main() {
  // Pick a poll that's currently hidden.
  const { data: hidden } = await sb
    .from('polls')
    .select('id, topic')
    .eq('status', 'active')
    .eq('is_live', false)
    .limit(1)

  if (!hidden || hidden.length === 0) {
    console.log('No hidden polls — nothing to test')
    return
  }
  const target = hidden[0]!
  console.log(`Target hidden poll: ${target.id} — "${target.topic}"`)

  // Insert synthetic voice
  const { data: inserted, error: insertErr } = await sb
    .from('poll_voices')
    .insert({
      poll_id: target.id,
      platform: 'manual',
      author_name: 'Freshness Test',
      author_handle: 'freshness-test',
      content: 'synthetic freshness test voice — delete me',
      stance: 'Neutral',
      engagement: 0,
    })
    .select('id')
    .single()

  if (insertErr || !inserted) {
    console.error('Insert failed:', insertErr)
    return
  }
  console.log(`Inserted synthetic voice id=${inserted.id}`)

  // Re-run reconcile
  const result = await reconcile()
  console.log(`Reconcile: hidden=${result.hidden}  unhidden=${result.unhidden}`)
  const unhidIds: string[] = result.unhidden_ids ?? []
  console.log(`Did our poll un-hide? ${unhidIds.includes(target.id) ? 'YES ✓' : 'NO ✗'}`)

  // Confirm DB state
  const { data: nowPoll } = await sb
    .from('polls')
    .select('is_live')
    .eq('id', target.id)
    .single()
  console.log(`DB state after promote: is_live=${nowPoll?.is_live}`)

  // Cleanup: delete the synthetic voice, re-reconcile to re-hide
  const { error: delErr } = await sb
    .from('poll_voices')
    .delete()
    .eq('id', inserted.id)
  if (delErr) console.error('Cleanup delete failed:', delErr)
  else console.log(`Cleaned up synthetic voice id=${inserted.id}`)

  const result2 = await reconcile()
  console.log(`Re-reconcile after cleanup: hidden=${result2.hidden}  unhidden=${result2.unhidden}`)
  const reHidden: string[] = result2.hidden_ids ?? []
  console.log(`Poll re-hidden after cleanup? ${reHidden.includes(target.id) ? 'YES ✓' : 'NO ✗'}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
