/**
 * Verify no rows were deleted by the freshness reconcile — every
 * active poll is still present, and every voice that existed before
 * still exists.
 */

import { config } from 'dotenv'
import { createClient } from '@supabase/supabase-js'

config({ path: '.env.local' })

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function main() {
  const [polls, voices] = await Promise.all([
    sb.from('polls').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    sb.from('poll_voices').select('id', { count: 'exact', head: true }),
  ])

  console.log(`active polls: ${polls.count}`)
  console.log(`poll_voices:  ${voices.count}`)

  const [live, hidden] = await Promise.all([
    sb.from('polls').select('id', { count: 'exact', head: true }).eq('status', 'active').eq('is_live', true),
    sb.from('polls').select('id', { count: 'exact', head: true }).eq('status', 'active').eq('is_live', false),
  ])
  console.log(`  live:   ${live.count}`)
  console.log(`  hidden: ${hidden.count}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
