import { createServiceClient } from '@/lib/supabase/server'
import type { ClassifiedVoice } from './types'

export async function ingestVoices(voices: ClassifiedVoice[]) {
  const supabase = createServiceClient()
  let inserted = 0
  let skipped = 0

  // Batch upsert in chunks to reduce round-trips
  const CHUNK = 50
  for (let i = 0; i < voices.length; i += CHUNK) {
    const chunk = voices.slice(i, i + CHUNK)
    const rows = chunk.map((v) => ({
      poll_id: v.pollId,
      platform: v.post.platform,
      author_name: v.post.authorName,
      author_handle: v.post.authorHandle,
      content: v.post.content,
      stance: v.stance,
      engagement: v.post.engagement,
      external_id: v.post.externalId,
      external_url: v.post.externalUrl,
      posted_at: v.post.postedAt,
    }))

    const { error, count } = await supabase
      .from('poll_voices')
      .upsert(rows, { onConflict: 'external_id', count: 'exact' })

    if (error) {
      console.error(`[Ingest] Chunk ${i} failed:`, error.message)
      skipped += chunk.length
    } else {
      inserted += count ?? chunk.length
    }
  }

  return { inserted, skipped }
}
