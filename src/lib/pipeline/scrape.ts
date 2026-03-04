import { searchAllPlatforms, searchNews, isEnabled as apiDirectEnabled } from '@/lib/apis/apidirect'
import { scrapeFreeSources } from './scrape-free'
import type { ScrapedPost } from './types'

/**
 * Scrape posts for a single poll. Uses API Direct (Twitter, Reddit, Forums,
 * News) as primary source, plus free Twitter scraper + Reddit JSON API for
 * additional voice coverage. Falls back to free sources only if API Direct
 * is unavailable.
 */
export async function scrapeForPoll(
  searchQueries: string[],
  limits = { twitter: 20, reddit: 20, forums: 5, news: 10 },
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  const useApiDirect = apiDirectEnabled()

  if (useApiDirect) {
    // Primary: API Direct (Twitter, Reddit, Forums, News)
    for (const query of searchQueries) {
      try {
        const [social, news] = await Promise.all([
          searchAllPlatforms(query, { twitter: limits.twitter, reddit: limits.reddit, forums: limits.forums }),
          searchNews(query, limits.news),
        ])

        addTwitter(posts, seen, social.twitter)
        addReddit(posts, seen, social.reddit)
        addForums(posts, seen, social.forums)
        addNews(posts, seen, news)
      } catch (e) {
        console.error(`[Scrape] API Direct failed for "${query}":`, e)
      }
    }
  }

  // Supplement (or fallback): free Reddit + Google News
  const allKeywords = searchQueries.flatMap((q) => q.split(/\s+/)).filter((w) => w.length > 3)
  const uniqueKeywords = [...new Set(allKeywords)].slice(0, 6)

  try {
    const freePosts = await scrapeFreeSources(uniqueKeywords)
    for (const p of freePosts) {
      if (seen.has(p.externalUrl) || seen.has(p.externalId)) continue
      seen.add(p.externalUrl)
      seen.add(p.externalId)
      posts.push(p)
    }
  } catch (e) {
    console.error('[Scrape] Free sources failed:', e)
  }

  return posts
}

function addTwitter(posts: ScrapedPost[], seen: Set<string>, items: { url: string; author?: string; snippet?: string; title?: string; likes?: number; retweets?: number; replies?: number; date?: string }[]) {
  for (const p of items) {
    if (seen.has(p.url)) continue
    seen.add(p.url)
    const text = p.snippet || p.title || ''
    if (text.length < 30) continue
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
}

function addReddit(posts: ScrapedPost[], seen: Set<string>, items: { url: string; author?: string; snippet?: string; title?: string; likes?: number; comments?: number; date?: string }[]) {
  for (const p of items) {
    if (seen.has(p.url)) continue
    seen.add(p.url)
    const text = p.snippet || p.title || ''
    if (text.length < 30) continue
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
}

function addForums(posts: ScrapedPost[], seen: Set<string>, items: { url: string; author?: string; source?: string; snippet?: string; title?: string; likes?: number; comments?: number; date?: string }[]) {
  for (const p of items) {
    if (seen.has(p.url)) continue
    seen.add(p.url)
    const text = p.snippet || p.title || ''
    if (text.length < 30) continue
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
}

function addNews(posts: ScrapedPost[], seen: Set<string>, items: { url: string; title?: string; snippet?: string; domain?: string; authors?: string[]; published_datetime_utc?: string }[]) {
  for (const a of items) {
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
