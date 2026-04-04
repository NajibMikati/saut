import { createServiceClient } from '@/lib/supabase/server'
import type { ScrapedPost, Classification } from './types'

function wordOverlap(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/).filter(w => w.length > 3))
  const wordsB = new Set(b.toLowerCase().split(/\s+/).filter(w => w.length > 3))
  if (wordsA.size === 0 || wordsB.size === 0) return 0
  let shared = 0
  for (const w of wordsA) if (wordsB.has(w)) shared++
  return shared / Math.min(wordsA.size, wordsB.size)
}

export async function ingestVoices(
  posts: ScrapedPost[],
  classifications: Map<string, Classification>,
) {
  const supabase = createServiceClient()
  let inserted = 0
  let skipped = 0
  let dedupSkipped = 0

  const classified = posts.filter((p) => classifications.has(p.externalId))
  const ids = classified.map((p) => p.externalId)

  const existSet = new Set<string>()
  for (let i = 0; i < ids.length; i += 200) {
    const batch = ids.slice(i, i + 200)
    const { data } = await supabase.from('poll_voices').select('external_id').in('external_id', batch)
    for (const row of data ?? []) {
      if (row.external_id) existSet.add(row.external_id)
    }
  }

  // Load existing voice content per poll for similarity dedup
  const pollIds = [...new Set([...classifications.values()].map(c => c.pollId))]
  const existingContentByPoll = new Map<string, string[]>()
  for (const pid of pollIds) {
    const { data } = await supabase
      .from('poll_voices')
      .select('content')
      .eq('poll_id', pid)
      .order('posted_at', { ascending: false })
      .limit(200)
    existingContentByPoll.set(pid, (data ?? []).map(v => v.content))
  }

  const THIRTY_DAYS_AGO = Date.now() - 30 * 24 * 60 * 60 * 1000
  let ageSkipped = 0

  const rows = classified
    .filter((p) => !existSet.has(p.externalId))
    .filter((p) => {
      if (p.postedAt && new Date(p.postedAt).getTime() < THIRTY_DAYS_AGO) { ageSkipped++; return false }
      return true
    })
    .filter((p) => {
      const c = classifications.get(p.externalId)!
      const existing = existingContentByPoll.get(c.pollId) ?? []
      const tooSimilar = existing.some(e => wordOverlap(e, p.content) > 0.6)
      if (tooSimilar) { dedupSkipped++; return false }
      existing.push(p.content)
      return true
    })
    .map((p) => {
      const c = classifications.get(p.externalId)!
      return {
        poll_id: c.pollId,
        platform: p.platform,
        author_name: p.authorName,
        author_handle: p.authorHandle,
        author_avatar: p.authorAvatar ?? null,
        content: p.content,
        stance: c.stance,
        engagement: p.engagement,
        external_id: p.externalId,
        external_url: p.externalUrl,
        posted_at: p.postedAt,
      }
    })

  skipped = classified.length - rows.length - dedupSkipped

  for (let i = 0; i < rows.length; i += 50) {
    const batch = rows.slice(i, i + 50)
    const { error } = await supabase.from('poll_voices').insert(batch)
    if (error) {
      console.error('[Ingest]', error.message)
    } else {
      inserted += batch.length
    }
  }

  if (ageSkipped > 0) console.log(`[Ingest] Age filter: ${ageSkipped} voices older than 30d skipped`)
  if (dedupSkipped > 0) console.log(`[Ingest] Content dedup: ${dedupSkipped} similar voices skipped`)
  return { inserted, skipped: skipped + dedupSkipped + ageSkipped }
}
