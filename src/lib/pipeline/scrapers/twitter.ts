import type { ScrapedPost } from '../types'
import type { CountryConfig } from '../country-config'
import { searchTwitter, type ApiDirectPost } from '@/lib/apis/apidirect'
import { isMediaOrBot, isOpinionContent } from '../filters/account-filter'

const MIN_LEN = 20
const MAX_LEN = 1000

function tweetIdFromUrl(url: string): string {
  return url.match(/status\/(\d+)/)?.[1] ?? url
}

function avatarFromAuthor(p: ApiDirectPost): string | undefined {
  // API Direct's twitter response surfaces avatar URLs under a few keys
  // across versions; prefer profile_image_url, fall back to others, and
  // never return an empty string.
  const raw = p as unknown as Record<string, unknown>
  const candidates = [
    raw.profile_image_url,
    raw.author_profile_image_url,
    raw.author_avatar,
    raw.avatar,
    raw.author_image,
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.startsWith('http')) return c
  }
  return undefined
}

function mapTwitterPost(p: ApiDirectPost): ScrapedPost | null {
  const text = (p.snippet || p.title || '').replace(/\s+/g, ' ').trim()
  if (text.length < MIN_LEN) return null
  const handle = (p.author || 'unknown').replace(/^@+/, '')
  if (isMediaOrBot(handle, handle)) return null
  if (!isOpinionContent(text)) return null

  return {
    externalId: `x_${tweetIdFromUrl(p.url)}`,
    platform: 'x',
    authorName: handle,
    authorHandle: handle.startsWith('@') ? handle : `@${handle}`,
    authorAvatar: avatarFromAuthor(p),
    content: text.slice(0, MAX_LEN),
    engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
    externalUrl: p.url,
    postedAt: p.date || new Date().toISOString(),
  }
}

export async function scrapeTwitter(
  queries: string[],
  _country: string,
  _cfg?: CountryConfig,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let totalQueries = 0

  for (const q of queries) {
    if (!q.trim()) continue
    totalQueries++
    try {
      const results = await searchTwitter(q, 30)
      for (const p of results) {
        if (!p.url || seen.has(p.url)) continue
        seen.add(p.url)
        const mapped = mapTwitterPost(p)
        if (mapped) posts.push(mapped)
      }
    } catch (e) {
      console.log(`[Twitter/AD] error "${q}":`, (e as Error).message?.slice(0, 80))
    }
  }

  console.log(`[Twitter/AD] ${posts.length} posts across ${totalQueries} queries`)
  return posts
}
