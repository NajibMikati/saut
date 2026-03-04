import { searchAllPlatforms, searchNews } from '@/lib/apis/apidirect'
import type { ScrapedPost } from './types'

/**
 * Uses the existing API Direct integration to search Twitter, Reddit, Forums,
 * and News for posts related to the given keywords.
 */
export async function scrapeAll(keywords: string[], limits?: { social?: number; news?: number }): Promise<ScrapedPost[]> {
  const socialLimit = limits?.social ?? 25
  const newsLimit = limits?.news ?? 10
  const query = keywords.slice(0, 5).join(' ')

  const [social, news] = await Promise.all([
    searchAllPlatforms(query, { twitter: socialLimit, reddit: socialLimit, forums: 10 }),
    searchNews(query, newsLimit),
  ])

  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  for (const p of social.twitter) {
    if (seen.has(p.url)) continue
    seen.add(p.url)
    const text = p.snippet || p.title
    if (!text || text.length < 30) continue

    posts.push({
      externalId: `tw_${hashUrl(p.url)}`,
      platform: 'X',
      authorName: p.author || 'Unknown',
      authorHandle: p.author ? `@${p.author}` : '@unknown',
      content: text.slice(0, 1000),
      engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
      externalUrl: p.url,
      postedAt: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
    })
  }

  for (const p of social.reddit) {
    if (seen.has(p.url)) continue
    seen.add(p.url)
    const text = p.snippet || p.title
    if (!text || text.length < 30) continue

    posts.push({
      externalId: `rd_${hashUrl(p.url)}`,
      platform: 'Reddit',
      authorName: p.author || 'Anonymous',
      authorHandle: p.author ? `u/${p.author}` : 'u/anonymous',
      content: text.slice(0, 1000),
      engagement: (p.likes ?? 0) + (p.comments ?? 0),
      externalUrl: p.url,
      postedAt: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
    })
  }

  for (const p of social.forums) {
    if (seen.has(p.url)) continue
    seen.add(p.url)
    const text = p.snippet || p.title
    if (!text || text.length < 30) continue

    posts.push({
      externalId: `fm_${hashUrl(p.url)}`,
      platform: 'Forum',
      authorName: p.author || p.source || 'Forum User',
      authorHandle: p.author || p.source || 'Forum',
      content: text.slice(0, 1000),
      engagement: (p.likes ?? 0) + (p.comments ?? 0),
      externalUrl: p.url,
      postedAt: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
    })
  }

  for (const a of news) {
    if (seen.has(a.url)) continue
    seen.add(a.url)
    if (!a.title || a.title.length < 20) continue

    posts.push({
      externalId: `nw_${hashUrl(a.url)}`,
      platform: 'News',
      authorName: a.authors?.[0] || a.domain || 'News',
      authorHandle: a.domain || 'News',
      content: a.snippet ? `${a.title}. ${a.snippet}`.slice(0, 1000) : a.title,
      engagement: 0,
      externalUrl: a.url,
      postedAt: a.published_datetime_utc ? new Date(a.published_datetime_utc).toISOString() : new Date().toISOString(),
    })
  }

  return posts
}

function hashUrl(url: string): string {
  let h = 0
  for (let i = 0; i < url.length; i++) h = ((h << 5) - h + url.charCodeAt(i)) | 0
  return Math.abs(h).toString(36)
}
