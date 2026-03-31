import type { ScrapedPost } from '../types'
import { isOpinionContent } from '../filters/account-filter'

export async function scrapeHackerNews(
  queries: string[],
  max = 15,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  for (const q of queries.slice(0, 4)) {
    try {
      const r = await fetch(
        `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(q)}&tags=comment&hitsPerPage=${max}`,
        { signal: AbortSignal.timeout(6000) },
      )
      if (!r.ok) continue

      const data = await r.json()
      for (const h of data.hits || []) {
        if (!h.comment_text || h.comment_text.length < 40 || seen.has(h.objectID))
          continue
        const cleaned = h.comment_text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
        if (!isOpinionContent(cleaned)) continue
        seen.add(h.objectID)
        posts.push({
          externalId: `hn_${h.objectID}`,
          platform: 'hackernews',
          authorName: h.author || 'hn_user',
          authorHandle: h.author || 'anonymous',
          content: h.comment_text
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 1500),
          engagement: h.points || 0,
          externalUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
          postedAt: h.created_at || new Date().toISOString(),
        })
      }
    } catch (e) {
      console.error(`[HN] "${q}":`, e)
    }
  }

  return posts
}
