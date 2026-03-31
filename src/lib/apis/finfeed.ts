/**
 * Prediction Markets — Polymarket integration via Gamma API.
 * Shows market odds alongside SAUT sentiment.
 * "SAUT 65% vs Polymarket 58%"
 */

const POLYMARKET_GAMMA = 'https://gamma-api.polymarket.com'

export interface MarketOdds {
  title: string
  url: string
  platform: string
  yesPrice: number
  noPrice: number
  volume: number
  lastUpdated: string
  status: string
  ticker: string
}

export interface MarketComparison {
  sautLeadingPct: number
  marketYesPct: number
  delta: number
  market: MarketOdds
}

interface GammaEvent {
  id: string
  slug: string
  title: string
  active: boolean
  closed: boolean
  volume: number
  markets?: GammaMarket[]
}

interface GammaMarket {
  question: string
  conditionId: string
  slug: string
  outcomePrices: string
  volume: string
  active: boolean
  closed: boolean
  lastTradePrice: number
  bestBid: number
  bestAsk: number
  endDateIso?: string
}

interface GammaSearchResponse {
  events?: GammaEvent[]
  pagination?: { hasMore: boolean; totalResults: number }
}

export async function searchPolymarketMarkets(query: string, limit = 5): Promise<MarketOdds[]> {
  try {
    const params = new URLSearchParams({
      q: query,
      limit_per_type: String(limit),
    })

    const res = await fetch(`${POLYMARKET_GAMMA}/public-search?${params}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    })

    if (!res.ok) {
      console.log(`[finfeed] polymarket search ${res.status}`)
      return []
    }

    const data = (await res.json()) as GammaSearchResponse
    if (!data.events?.length) return []

    return data.events
      .filter((e) => !e.closed && e.active && e.markets?.length)
      .flatMap((event) =>
        (event.markets ?? [])
          .filter((m) => m.active && !m.closed)
          .map((m) => {
            let yesPrice = 50
            try {
              const prices = JSON.parse(m.outcomePrices)
              yesPrice = Math.round(parseFloat(prices[0]) * 100)
            } catch {
              if (m.lastTradePrice) yesPrice = Math.round(m.lastTradePrice * 100)
            }

            return {
              title: m.question || event.title,
              url: `https://polymarket.com/event/${event.slug}`,
              platform: 'Polymarket',
              yesPrice,
              noPrice: 100 - yesPrice,
              volume: Math.round(parseFloat(m.volume ?? '0')),
              lastUpdated: m.endDateIso ?? new Date().toISOString(),
              status: 'open',
              ticker: m.conditionId,
            }
          }),
      )
      .sort((a, b) => b.volume - a.volume)
      .slice(0, limit)
  } catch (err) {
    console.log(`[finfeed] polymarket error:`, err)
    return []
  }
}

export async function searchKalshiMarkets(_query: string, _limit = 5): Promise<MarketOdds[]> {
  return []
}

const STOP = new Set([
  'should', 'would', 'could', 'does', 'have', 'been', 'will', 'that',
  'this', 'with', 'from', 'they', 'their', 'about', 'what', 'when',
  'where', 'which', 'there', 'ever', 'actually', 'really', 'getting',
  'being', 'more', 'than', 'into', 'your', 'just', 'also', 'only',
  'are', 'the', 'for', 'and', 'not', 'any', 'can', 'its', 'how',
  'global', 'better', 'worse', 'ones', 'new', 'next',
])

function extractKeywords(text: string): string[] {
  return text
    .replace(/["""''?!.,:;()\[\]—–\/]/g, ' ')
    .replace(/'s\b/g, '')
    .split(/\s+/)
    .filter((w) => {
      if (STOP.has(w.toLowerCase())) return false
      if (/^\d{4}$/.test(w)) return false
      if (w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w)) return true
      return w.length > 2
    })
    .filter(Boolean)
}

function buildSearchQueries(pollQuestion: string): string[] {
  const words = extractKeywords(pollQuestion)
  if (!words.length) return []

  const queries: string[] = []

  // Primary: first 2-3 most distinctive words
  queries.push(words.slice(0, 3).join(' '))

  // Secondary: try with just the first 2 if we have 3+
  if (words.length >= 3) {
    queries.push(words.slice(0, 2).join(' '))
  }

  // Tertiary: if there's a proper noun (capitalized), use it alone
  const proper = words.find((w) => w.length > 3 && w[0] === w[0]!.toUpperCase() && w !== w.toUpperCase())
  if (proper && !queries.some((q) => q.toLowerCase() === proper.toLowerCase())) {
    queries.push(proper)
  }

  return [...new Set(queries)]
}

function relevanceScore(pollTopic: string, marketTitle: string): number {
  const pollWords = pollTopic.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2)
  const marketText = marketTitle.toLowerCase()
  let matches = 0
  for (const w of pollWords) {
    if (marketText.includes(w)) matches++
  }
  return matches
}

export async function findRelatedMarkets(pollQuestion: string, _pollOptions: string[]): Promise<MarketOdds[]> {
  const queries = buildSearchQueries(pollQuestion)
  if (!queries.length) return []

  const all: MarketOdds[] = []
  const seenTickers = new Set<string>()

  for (const query of queries) {
    if (all.length >= 5) break
    const results = await searchPolymarketMarkets(query, 5)
    for (const r of results) {
      if (seenTickers.has(r.ticker)) continue
      const score = relevanceScore(pollQuestion, r.title)
      if (score >= 2) {
        seenTickers.add(r.ticker)
        all.push(r)
      }
    }
  }

  all.sort((a, b) => b.volume - a.volume)

  console.log(`[finfeed] queries=${JSON.stringify(queries)} results=${all.length}`)
  return all.slice(0, 3)
}

export function compareWithMarket(
  sautLeadingPct: number,
  markets: MarketOdds[],
): MarketComparison | null {
  if (markets.length === 0) return null
  const best = markets.reduce((a, b) => (a.volume > b.volume ? a : b))
  return {
    sautLeadingPct,
    marketYesPct: best.yesPrice,
    delta: sautLeadingPct - best.yesPrice,
    market: best,
  }
}

export function isEnabled(): boolean {
  return true
}
