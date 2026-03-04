import { createServiceClient } from '@/lib/supabase/server'
import type { ClassifiedVoice } from './types'

const BATCH_SIZE = 50

export async function ingestVoices(voices: ClassifiedVoice[]) {
  const supabase = createServiceClient()
  let inserted = 0
  let skipped = 0

  // First, fetch all existing external_ids in one query to avoid N+1
  const externalIds = voices.map((v) => v.post.externalId).filter(Boolean)
  const existingIds = new Set<string>()

  for (let i = 0; i < externalIds.length; i += 200) {
    const batch = externalIds.slice(i, i + 200)
    const { data } = await supabase
      .from('poll_voices')
      .select('external_id')
      .in('external_id', batch)

    for (const row of data ?? []) {
      if (row.external_id) existingIds.add(row.external_id)
    }
  }

  // Filter to only new voices
  const newVoices = voices.filter((v) => {
    if (existingIds.has(v.post.externalId)) {
      skipped++
      return false
    }
    return true
  })

  // Batch insert
  for (let i = 0; i < newVoices.length; i += BATCH_SIZE) {
    const batch = newVoices.slice(i, i + BATCH_SIZE)
    const rows = batch.map((v) => ({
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

    const { error, data } = await supabase.from('poll_voices').insert(rows).select('id')

    if (error) {
      console.error(`[Ingest] Batch ${i} error:`, error.message)
      // Fall back to individual inserts for this batch
      for (const row of rows) {
        const { error: e2 } = await supabase.from('poll_voices').insert(row)
        if (e2) { skipped++ } else { inserted++ }
      }
    } else {
      inserted += data?.length ?? rows.length
    }
  }

  return { inserted, skipped }
}
