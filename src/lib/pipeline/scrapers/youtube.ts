import type { ScrapedPost } from '../types'
import { searchYouTube } from '@/lib/apis/apidirect'

function videoIdFromUrl(url: string): string {
  return (
    url.match(/[?&]v=([^&]+)/)?.[1] ??
    url.match(/youtu\.be\/([^?]+)/)?.[1] ??
    url
  )
}

export async function scrapeYouTube(
  queries: string[],
  country: string,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let totalQueries = 0

  for (const q of queries) {
    if (!q.trim()) continue
    totalQueries++

    let results
    try {
      results = await searchYouTube(q, { limit: 10, country: country || undefined })
    } catch (e) {
      console.log(`[YouTube/AD] error "${q}":`, (e as Error).message?.slice(0, 80))
      continue
    }

    for (const v of results) {
      if (!v.url || seen.has(v.url)) continue
      seen.add(v.url)

      const title = (v.title || '').trim()
      const description = (v.description || '').replace(/\s+/g, ' ').trim()
      const text = [title, description].filter(Boolean).join(' — ').slice(0, 1500)
      if (text.length < 30) continue

      const channel = v.channel || 'YouTube'
      // API Direct does not currently expose a YouTube comments endpoint, so we
      // surface the video itself as a single voice (title + description).
      posts.push({
        externalId: `yt_${videoIdFromUrl(v.url)}`,
        platform: 'YouTube',
        authorName: channel,
        authorHandle: channel.startsWith('@') ? channel : `@${channel.replace(/\s+/g, '')}`,
        authorAvatar: v.thumbnail,
        content: text,
        engagement: (v.views ?? 0) + (v.likes ?? 0),
        externalUrl: v.url,
        postedAt: v.published_at || new Date().toISOString(),
      })
    }
  }

  console.log(`[YouTube/AD] ${posts.length} posts across ${totalQueries} queries`)
  return posts
}
