import { searchAllPlatforms, searchNews } from '@/lib/apis/apidirect'
import type { ScrapedPost } from './types'

/**
 * Scrape posts for a single poll using API Direct.
 * Runs multiple search queries per poll for broader coverage.
 */
export async function scrapeForPoll(
  searchQueries: string[],
  limits = { twitter: 20, reddit: 20, forums: 5, news: 10 },
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  // Run each search query and merge results
  const results = await Promise.all(
    searchQueries.map(async (query) => {
      const [social, news] = await Promise.all([
        searchAllPlatforms(query, { twitter: limits.twitter, reddit: limits.reddit, forums: limits.forums }),
        searchNews(query, limits.news),
      ])
      return { social, news }
    }),
  )

  for (const { social, news } of results) {
    for (const p of social.twitter) {
      const key = p.url
      if (seen.has(key)) continue
      seen.add(key)
      const text = p.snippet || p.title
      if (!text || text.length < 30) continue

      posts.push({
        externalId: `tw_${hash(p.url)}`,
        platform: 'X',
        authorName: p.author || 'Unknown',
        authorHandle: p.author ? `@${p.author}` : '@unknown',
        content: text.slice(0, 1000),
        engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
        externalUrl: p.url,
        postedAt: safeDate(p.date),
      })
    }

    for (const p of social.reddit) {
      if (seen.has(p.url)) continue
      seen.add(p.url)
      const text = p.snippet || p.title
      if (!text || text.length < 30) continue

      posts.push({
        externalId: `rd_${hash(p.url)}`,
        platform: 'Reddit',
        authorName: p.author || 'Anonymous',
        authorHandle: p.author ? `u/${p.author}` : 'u/anonymous',
        content: text.slice(0, 1000),
        engagement: (p.likes ?? 0) + (p.comments ?? 0),
        externalUrl: p.url,
        postedAt: safeDate(p.date),
      })
    }

    for (const p of social.forums) {
      if (seen.has(p.url)) continue
      seen.add(p.url)
      const text = p.snippet || p.title
      if (!text || text.length < 30) continue

      posts.push({
        externalId: `fm_${hash(p.url)}`,
        platform: 'Forum',
        authorName: p.author || p.source || 'Forum User',
        authorHandle: p.author || p.source || 'Forum',
        content: text.slice(0, 1000),
        engagement: (p.likes ?? 0) + (p.comments ?? 0),
        externalUrl: p.url,
        postedAt: safeDate(p.date),
      })
    }

    for (const a of news) {
      if (seen.has(a.url)) continue
      seen.add(a.url)
      if (!a.title || a.title.length < 20) continue

      posts.push({
        externalId: `nw_${hash(a.url)}`,
        platform: 'News',
        authorName: a.authors?.[0] || a.domain || 'News',
        authorHandle: a.domain || 'News',
        content: a.snippet ? `${a.title}. ${a.snippet}`.slice(0, 1000) : a.title,
        engagement: 0,
        externalUrl: a.url,
        postedAt: a.published_datetime_utc ? new Date(a.published_datetime_utc).toISOString() : new Date().toISOString(),
      })
    }
  }

  return posts
}

function hash(url: string): string {
  let h = 0
  for (let i = 0; i < url.length; i++) h = ((h << 5) - h + url.charCodeAt(i)) | 0
  return Math.abs(h).toString(36)
}

function safeDate(d?: string): string {
  if (!d) return new Date().toISOString()
  const ts = new Date(d).getTime()
  return isNaN(ts) ? new Date().toISOString() : new Date(ts).toISOString()
}
