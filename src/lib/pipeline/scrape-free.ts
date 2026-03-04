import { scrapeTwitterForPoll } from './scrape-twitter'
import { scrapeRedditForPoll } from './scrape-reddit'
import type { ScrapedPost } from './types'

/**
 * In-house voice scraper. Twitter + Reddit in parallel, deduped.
 * Accepts separate query lists so each platform gets optimal phrasing.
 */
export async function scrapeVoices(
  twitterQueries: string[],
  redditQueries: string[],
  limits = { twitter: 40, reddit: 60 },
): Promise<ScrapedPost[]> {
  const scrapers: Promise<ScrapedPost[]>[] = []

  if (twitterQueries.length > 0) {
    scrapers.push(scrapeTwitterForPoll(twitterQueries, limits.twitter))
  }
  if (redditQueries.length > 0) {
    scrapers.push(scrapeRedditForPoll(redditQueries, limits.reddit))
  }

  const results = await Promise.all(scrapers)
  const all = results.flat()

  const seen = new Set<string>()
  return all.filter((p) => {
    if (seen.has(p.externalId)) return false
    seen.add(p.externalId)
    return true
  })
}
