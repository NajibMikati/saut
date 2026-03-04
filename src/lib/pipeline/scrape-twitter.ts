import { Scraper, SearchMode } from '@the-convocation/twitter-scraper'
import type { ScrapedPost } from './types'

let _scraper: Scraper | null = null
let _initFailed = false

async function getScraper(): Promise<Scraper | null> {
  if (_scraper) return _scraper
  if (_initFailed) return null

  try {
    const scraper = new Scraper()

    const cookiesJson = process.env.TWITTER_COOKIES
    if (cookiesJson) {
      try {
        const raw: { name: string; value: string; domain?: string; path?: string }[] = JSON.parse(cookiesJson)
        const cookieStrings = raw.map(
          (c) => `${c.name}=${c.value}; Domain=${c.domain ?? '.x.com'}; Path=${c.path ?? '/'}`,
        )
        await scraper.setCookies(cookieStrings)

        if (await scraper.isLoggedIn()) {
          console.log('[X] Authenticated via cookies')
          _scraper = scraper
          return scraper
        }
        console.warn('[X] Cookie auth failed, trying guest...')
      } catch (e) {
        console.warn('[X] Cookie parse error:', (e as Error).message)
      }
    }

    // Guest mode fallback
    console.log('[X] Using guest mode')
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
  limit = 40,
): Promise<ScrapedPost[]> {
  const scraper = await getScraper()
  if (!scraper) return []

  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  const perQuery = Math.ceil(limit / queries.length)

  for (const query of queries) {
    try {
      const tweets = await withTimeout(
        collectTweets(scraper, query, perQuery, seen),
        15000,
      )
      posts.push(...tweets)
    } catch (e) {
      const msg = (e as Error).message?.slice(0, 60) ?? ''
      if (msg !== 'timeout') {
        console.warn(`[X] "${query.slice(0, 25)}" error: ${msg}`)
      }
    }
  }

  if (posts.length > 0) {
    console.log(`[X] ${posts.length} tweets`)
  }
  return posts
}

async function collectTweets(
  scraper: Scraper,
  query: string,
  limit: number,
  seen: Set<string>,
): Promise<ScrapedPost[]> {
  const results: ScrapedPost[] = []
  const it = scraper.searchTweets(query, limit, SearchMode.Latest)

  for await (const tweet of it) {
    if (!tweet.text || tweet.text.length < 25) continue
    const id = tweet.id ?? ''
    if (!id || seen.has(id)) continue
    seen.add(id)

    const handle = tweet.username ?? tweet.userId ?? 'anon'

    results.push({
      externalId: `x_${id}`,
      platform: 'X',
      authorName: tweet.name ?? handle,
      authorHandle: `@${handle}`,
      content: tweet.text.slice(0, 1000),
      engagement: (tweet.likes ?? 0) + (tweet.retweets ?? 0) + (tweet.replies ?? 0),
      externalUrl: `https://x.com/${handle}/status/${id}`,
      postedAt: tweet.timeParsed?.toISOString() ?? new Date().toISOString(),
    })

    if (results.length >= limit) break
  }

  return results
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise
      .then((v) => { clearTimeout(timer); resolve(v) })
      .catch((e) => { clearTimeout(timer); reject(e) })
  })
}
