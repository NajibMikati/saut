import { createServiceClient } from '@/lib/supabase/server'
import type { ScrapedPost, Classification } from './types'

export async function ingestVoices(
  posts: ScrapedPost[],
  classifications: Map<string, Classification>,
) {
  const supabase = createServiceClient()
  let inserted = 0
  let skipped = 0

  for (const post of posts) {
    const cls = classifications.get(post.externalId)
    if (!cls) { skipped++; continue }

    const { error } = await supabase.from('poll_voices').upsert(
      {
        poll_id: cls.pollId,
        platform: post.platform,
        author_name: post.authorName,
        author_handle: post.authorHandle,
        content: post.content,
        stance: cls.stance,
        engagement: post.engagement,
        external_id: post.externalId,
        external_url: post.externalUrl,
        posted_at: post.postedAt,
      },
      { onConflict: 'external_id' },
    )

    if (error) {
      console.error(`[Ingest] ${post.externalId}:`, error.message)
      skipped++
    } else {
      inserted++
    }
  }

  return { inserted, skipped }
}
