/**
 * Prediction Markets integration — shows market odds alongside SAUT sentiment.
 * Uses Kalshi's free public API (no auth) for market search and odds.
 * Uses FinFeedAPI for OHLCV data when key is available.
 *
 * "SAUT 65% vs Market 58%" — shows how public sentiment compares to prediction markets.
 */

const FINFEED_KEY = process.env.FINFEED_API_KEY
const KALSHI_BASE = 'https://api.elections.kalshi.com/trade-api/v2'

export interface MarketOdds {
  title: string
  url: string
  platform: string
  yesPrice: number       // 0-100 (percentage)
  noPrice: number        // 0-100
  volume: number
  lastUpdated: string
  status: string
  ticker: string
}

export interface MarketComparison {
  sautLeadingPct: number
  marketYesPct: number
  delta: number          // saut - market (positive = SAUT more bullish)
  market: MarketOdds
}

interface KalshiMarket {
  ticker: string
  title: string
  subtitle?: string
  status: string
  yes_bid?: number
  yes_ask?: number
  no_bid?: number
  no_ask?: number
  last_price?: number
  volume?: number
  open_time?: string
  close_time?: string
  result?: string
  event_ticker?: string
}

interface KalshiMarketsResponse {
  markets?: KalshiMarket[]
  cursor?: string
}

/**
 * Search Kalshi for prediction markets related to a topic.
 * Uses the free public API — no authentication required.
 */
export async function searchKalshiMarkets(query: string, limit = 5): Promise<MarketOdds[]> {
  try {
    const params = new URLSearchParams({
      limit: String(limit),
      status: 'open',
    })

    const res = await fetch(`${KALSHI_BASE}/markets?${params}`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      console.log(`[finfeed] kalshi ${res.status}`)
      return []
    }

    const data = (await res.json()) as KalshiMarketsResponse
    if (!data.markets?.length) return []

    const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 3)

    return data.markets
      .filter((m) => {
        const text = `${m.title} ${m.subtitle ?? ''}`.toLowerCase()
        const matchCount = queryWords.filter((w) => text.includes(w)).length
        return matchCount >= 2 || (matchCount >= 1 && queryWords.length <= 2)
      })
      .map((m) => ({
        title: m.title,
        url: `https://kalshi.com/markets/${m.event_ticker ?? m.ticker}`,
        platform: 'Kalshi',
        yesPrice: Math.round((m.last_price ?? m.yes_bid ?? 0) * 100),
        noPrice: Math.round((1 - (m.last_price ?? m.yes_bid ?? 0)) * 100),
        volume: m.volume ?? 0,
        lastUpdated: m.close_time ?? new Date().toISOString(),
        status: m.status,
        ticker: m.ticker,
      }))
      .slice(0, limit)
  } catch (err) {
    console.log(`[finfeed] kalshi error:`, err)
    return []
  }
}

/**
 * Search Polymarket for related prediction markets.
 * Uses the public CLOB API.
 */
export async function searchPolymarketMarkets(query: string, limit = 5): Promise<MarketOdds[]> {
  try {
    const res = await fetch(`https://clob.polymarket.com/markets?limit=${limit}&next_cursor=MA==`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) return []

    const data = (await res.json()) as PolymarketResponse
    if (!data.data?.length) return []

    const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 3)

    return data.data
      .filter((m) => {
        const text = `${m.question} ${m.description ?? ''}`.toLowerCase()
        const matchCount = queryWords.filter((w) => text.includes(w)).length
        return matchCount >= 2 || (matchCount >= 1 && queryWords.length <= 2)
      })
      .map((m) => {
        const yesToken = m.tokens?.find((t) => t.outcome === 'Yes')
        const yesPrice = yesToken?.price ? Math.round(parseFloat(yesToken.price) * 100) : 50
        return {
          title: m.question,
          url: `https://polymarket.com/event/${m.condition_id}`,
          platform: 'Polymarket',
          yesPrice,
          noPrice: 100 - yesPrice,
          volume: Math.round(parseFloat(m.volume ?? '0')),
          lastUpdated: m.end_date_iso ?? new Date().toISOString(),
          status: m.active ? 'open' : 'closed',
          ticker: m.condition_id,
        }
      })
      .slice(0, limit)
  } catch (err) {
    console.log(`[finfeed] polymarket error:`, err)
    return []
  }
}

interface PolymarketResponse {
  data?: PolymarketMarket[]
  next_cursor?: string
}

interface PolymarketMarket {
  condition_id: string
  question: string
  description?: string
  tokens?: { outcome: string; price: string }[]
  volume?: string
  active: boolean
  end_date_iso?: string
}

/**
 * Find the best matching prediction market for a poll topic.
 * Searches Kalshi (free) and Polymarket (free).
 */
export async function findRelatedMarkets(pollQuestion: string, pollOptions: string[]): Promise<MarketOdds[]> {
  const keywords = pollQuestion
    .replace(/["""''?!.,:;()\[\]]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !/^(should|would|could|does|have|been|will|that|this|with|from|they|their|about)$/i.test(w))
    .slice(0, 5)
    .join(' ')

  if (!keywords) return []

  const [kalshi, polymarket] = await Promise.allSettled([
    searchKalshiMarkets(keywords),
    searchPolymarketMarkets(keywords),
  ])

  const all: MarketOdds[] = []
  if (kalshi.status === 'fulfilled') all.push(...kalshi.value)
  if (polymarket.status === 'fulfilled') all.push(...polymarket.value)

  console.log(`[finfeed] query="${keywords}" kalshi=${kalshi.status === 'fulfilled' ? kalshi.value.length : 'FAIL'} poly=${polymarket.status === 'fulfilled' ? polymarket.value.length : 'FAIL'}`)

  return all
}

/**
 * Compare SAUT poll sentiment with prediction market odds.
 * Returns a comparison object showing the delta.
 */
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
  return true // Kalshi + Polymarket are free, always available
}
