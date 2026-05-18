/**
 * One-off backfill: populate `polls.image_url` for any row where it is NULL,
 * using the legal cascade (Wikipedia → Unsplash → category placeholder).
 *
 * Usage:
 *   npx tsx scripts/backfill-poll-images.ts
 *
 * Idempotent: only touches rows whose image_url IS NULL. Re-running is safe.
 */
import 'dotenv/config'
import { resolvePollImage } from '../src/lib/pipeline/image-resolver'
import { createServiceClient } from '../src/lib/supabase/server'

async function main() {
  const supabase = createServiceClient()
  const { data: polls, error } = await supabase
    .from('polls')
    .select('id, topic, category')
    .is('image_url', null)

  if (error) {
    console.error('Failed to list polls:', error.message)
    process.exit(1)
  }
  if (!polls || polls.length === 0) {
    console.log('No polls to backfill')
    return
  }

  console.log(`Backfilling ${polls.length} polls`)
  let ok = 0
  let miss = 0

  for (const poll of polls) {
    try {
      const url = await resolvePollImage(poll as { id: string; topic: string; category: string | null })
      if (url) {
        await supabase.from('polls').update({ image_url: url }).eq('id', poll.id)
        console.log(`✓ ${poll.id} → ${url}`)
        ok++
      } else {
        console.log(`✗ ${poll.id} (no image found)`)
        miss++
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      console.log(`! ${poll.id} error: ${msg}`)
      miss++
    }
    // Be polite to Wikipedia/Unsplash rate limits.
    await new Promise((r) => setTimeout(r, 1000))
  }

  console.log(`\nDone — resolved: ${ok}, missed/errored: ${miss}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
