import type { ScrapedPost } from '../types'
import { withTimeout } from '../utils'

let ytsr: ((query: string, opts: { limit: number }) => Promise<{
  items: { type: string; id?: string; title?: string }[]
}>) | null = null

let ytcm: {
  getComments: (opts: { videoId: string; sortByNewest: boolean }) => Promise<{
    comments: { commentId?: string; text?: string; author?: string; authorId?: string; authorThumb?: string; likes?: string; time?: string }[]
  }>
} | null = null

try {
  ytsr = require('ytsr')
} catch { /* not available */ }

try {
  ytcm = require('@freetube/yt-comment-scraper')
} catch { /* not available */ }

const YT_API_KEY = process.env.YOUTUBE_API_KEY

export async function scrapeYouTube(
  queries: string[],
  country: string,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seenVids = new Set<string>()

  if (YT_API_KEY) {
    return scrapeWithAPI(queries, country, posts, seenVids)
  }

  if (!ytsr) {
    console.log('[YT] No ytsr or API key — skipping')
    return []
  }

  for (const q of queries.slice(0, 3)) {
    try {
      const results = await withTimeout(ytsr(`${q} ${country}`, { limit: 5 }), 6000, 'ytsr')
      const videos = (results?.items ?? []).filter((i) => i.type === 'video').slice(0, 3)

      for (const v of videos) {
        const videoId = v.id
        if (!videoId || seenVids.has(videoId)) continue
        seenVids.add(videoId)
        await scrapeComments(videoId, posts)
      }
    } catch {
      /* search failed — continue */
    }
  }

  console.log(`[YT] ${posts.length} comments`)
  return posts
}

async function scrapeWithAPI(
  queries: string[],
  country: string,
  posts: ScrapedPost[],
  seenVids: Set<string>,
): Promise<ScrapedPost[]> {
  for (const query of queries.slice(0, 3)) {
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query + ' ' + country)}&type=video&order=date&maxResults=5&key=${YT_API_KEY}`
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
      if (!res.ok) continue
      const data = await res.json()

      for (const item of data.items || []) {
        const videoId = item.id?.videoId
        if (!videoId || seenVids.has(videoId)) continue
        seenVids.add(videoId)
        await scrapeComments(videoId, posts)
      }
    } catch {
      /* API call failed */
    }
  }

  console.log(`[YT] ${posts.length} comments (API)`)
  return posts
}

async function scrapeComments(videoId: string, posts: ScrapedPost[]): Promise<void> {
  if (!ytcm) return
  try {
    const r = await withTimeout(
      ytcm.getComments({ videoId, sortByNewest: true }),
      6000,
      `yt:${videoId}`,
    )
    for (const c of (r.comments || []).slice(0, 10)) {
      if (!c.text || c.text.length < 30) continue
      posts.push({
        externalId: `yt_${c.commentId || videoId + '_' + posts.length}`,
        platform: 'YouTube',
        authorName: c.author || 'YouTuber',
        authorHandle: c.authorId ? `@${c.authorId}` : '@unknown',
        authorAvatar: c.authorThumb,
        content: c.text.slice(0, 1500),
        engagement: parseInt(c.likes || '0') || 0,
        externalUrl: `https://youtube.com/watch?v=${videoId}`,
        postedAt: parseRelativeTime(c.time || ''),
      })
    }
  } catch {
    /* comments unavailable */
  }
}

function parseRelativeTime(s: string): string {
  const now = Date.now()
  const n = parseInt(s) || 1
  if (s.includes('hour')) return new Date(now - n * 3600000).toISOString()
  if (s.includes('day')) return new Date(now - n * 86400000).toISOString()
  if (s.includes('week')) return new Date(now - n * 604800000).toISOString()
  if (s.includes('month')) return new Date(now - n * 2592000000).toISOString()
  return new Date().toISOString()
}
