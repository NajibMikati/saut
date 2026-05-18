import type { ScrapedPost } from '../types'
import { searchRedditAD, type ApiDirectPost } from '@/lib/apis/apidirect'
import { isMediaOrBot, isOpinionContent } from '../filters/account-filter'

const MIN_LEN = 30
const MAX_LEN = 1500

function tweetIdFromUrl(url: string): string {
  return url.match(/\/comments\/([a-z0-9]+)/i)?.[1] ?? url
}

function mapRedditPost(p: ApiDirectPost): ScrapedPost | null {
  const text = (p.snippet || p.title || '').trim()
  if (text.length < MIN_LEN) return null
  const handle = (p.author || 'anonymous').replace(/^u\//, '')
  if (isMediaOrBot(handle, handle)) return null
  if (!isOpinionContent(text)) return null

  const externalId = `reddit_${tweetIdFromUrl(p.url)}`
  return {
    externalId,
    platform: 'reddit',
    authorName: handle,
    authorHandle: `u/${handle}`,
    content: text.slice(0, MAX_LEN),
    engagement: (p.likes ?? 0) + (p.comments ?? 0) + (p.replies ?? 0),
    externalUrl: p.url,
    postedAt: p.date || new Date().toISOString(),
  }
}

export async function scrapeReddit(
  subreddits: string[],
  queries: string[],
  maxPerQuery = 30,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let totalQueries = 0

  for (const rawQ of queries) {
    if (!rawQ.trim()) continue
    totalQueries++

    // API Direct's reddit endpoint accepts the same `query` parameter we use
    // elsewhere; `subreddit:<name>` operators work for refining searches.
    const queriesForThisRound: string[] = []
    if (subreddits.length > 0) {
      // Build OR-joined subreddit prefix once per query so callers still get
      // subreddit-scoped reach without firing N requests per subreddit.
      const subPrefix = subreddits
        .slice(0, 6)
        .map((s) => `subreddit:${s.replace(/^r\//i, '')}`)
        .join(' OR ')
      queriesForThisRound.push(`(${subPrefix}) ${rawQ}`)
    } else {
      queriesForThisRound.push(rawQ)
    }

    for (const q of queriesForThisRound) {
      try {
        const results = await searchRedditAD(q, maxPerQuery)
        for (const p of results) {
          if (!p.url || seen.has(p.url)) continue
          seen.add(p.url)
          const mapped = mapRedditPost(p)
          if (mapped) posts.push(mapped)
        }
      } catch (e) {
        console.log(`[Reddit/AD] error "${q}":`, (e as Error).message?.slice(0, 80))
      }
    }
  }

  console.log(`[Reddit/AD] ${posts.length} posts across ${totalQueries} queries`)
  return posts
}
