import { scrapeTwitterForPoll, isTwitterReady } from './scrape-twitter'
import { scrapeRedditForPoll } from './scrape-reddit'
import type { ScrapedPost } from './types'

/**
 * In-house voice scraper — goes directly to Twitter (via @the-convocation/twitter-scraper)
 * and Reddit (public JSON API). No paid API middleman. Fully parallel.
 */
export async function scrapeVoices(
  queries: string[],
  limits = { twitter: 30, reddit: 40 },
): Promise<ScrapedPost[]> {
  const scrapers: Promise<ScrapedPost[]>[] = []

  if (isTwitterReady()) {
    scrapers.push(scrapeTwitterForPoll(queries, limits.twitter))
  }
  scrapers.push(scrapeRedditForPoll(queries, limits.reddit))

  const results = await Promise.all(scrapers)
  const all = results.flat()

  // Deduplicate by external ID
  const seen = new Set<string>()
  return all.filter((p) => {
    if (seen.has(p.externalId)) return false
    seen.add(p.externalId)
    return true
  })
}

/**
 * Legacy export — still used by scrape.ts as supplement.
 */
export async function scrapeFreeSources(keywords: string[]): Promise<ScrapedPost[]> {
  return scrapeVoices(keywords)
}
