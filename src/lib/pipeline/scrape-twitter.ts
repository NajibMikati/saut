import { Scraper, SearchMode } from '@the-convocation/twitter-scraper'
import type { ScrapedPost } from './types'

let _scraper: Scraper | null = null
let _initFailed = false

async function getScraper(): Promise<Scraper | null> {
  if (_scraper) return _scraper
  if (_initFailed) return null

  const cookiesJson = process.env.TWITTER_COOKIES
  if (!cookiesJson) {
    console.warn('[X] TWITTER_COOKIES not set — skipping')
    _initFailed = true
    return null
  }

  try {
    const scraper = new Scraper()
    const cookies = JSON.parse(cookiesJson)
    await scraper.setCookies(cookies)

    if (!(await scraper.isLoggedIn())) {
      console.error('[X] Cookie auth failed')
      _initFailed = true
      return null
    }

    console.log('[X] Authenticated')
    _scraper = scraper
    return scraper
  } catch (e) {
    console.error('[X] Init error:', e)
    _initFailed = true
    return null
  }
}

export async function scrapeTwitterForPoll(
  queries: string[],
  limit = 30,
): Promise<ScrapedPost[]> {
  const scraper = await getScraper()
  if (!scraper) return []

  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  const perQuery = Math.ceil(limit / queries.length)

  for (const query of queries) {
    try {
      let count = 0
      const it = scraper.searchTweets(query, perQuery, SearchMode.Latest)

      for await (const tweet of it) {
        if (!tweet.text || tweet.text.length < 25) continue
        const id = tweet.id ?? ''
        if (!id || seen.has(id)) continue
        seen.add(id)

        const handle = tweet.username ?? tweet.userId ?? 'anon'

        posts.push({
          externalId: `x_${id}`,
          platform: 'X',
          authorName: tweet.name ?? handle,
          authorHandle: `@${handle}`,
          content: tweet.text.slice(0, 1000),
          engagement: (tweet.likes ?? 0) + (tweet.retweets ?? 0) + (tweet.replies ?? 0),
          externalUrl: `https://x.com/${handle}/status/${id}`,
          postedAt: tweet.timeParsed?.toISOString() ?? new Date().toISOString(),
        })

        count++
        if (count >= perQuery) break
      }
    } catch (e) {
      console.warn(`[X] Query "${query}" failed:`, (e as Error).message?.slice(0, 80))
    }
  }

  return posts
}

export function isTwitterReady(): boolean {
  return !!process.env.TWITTER_COOKIES && !_initFailed
}
