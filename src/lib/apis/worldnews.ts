/**
 * WorldNewsAPI.com — global/local news search with sentiment scores.
 * Free tier: 100 requests/day, 1000 articles/day.
 *
 * Docs: https://worldnewsapi.com/docs/search-news/
 */

import { flags } from './flags'

export interface WorldNewsArticle {
  id: number
  title: string
  text: string
  summary: string | null
  url: string
  image: string | null
  publish_date: string
  authors: string[]
  language: string
  source_country: string
  sentiment: number          // -1 to 1 scale
  category: string | null
}

interface RawArticle {
  id: number
  title: string
  text: string
  summary: string | null
  url: string
  image: string | null
  publish_date: string
  authors: string[]
  language: string
  source_country: string
  sentiment: number
  category: string | null
}

export async function searchWorldNews(query: string, maxResults = 10): Promise<WorldNewsArticle[]> {
  if (!flags.worldnews) return []

  const key = process.env.WORLDNEWS_KEY!
  const text = encodeURIComponent(query.slice(0, 256))

  const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000).toISOString().split('T')[0]
  const today = new Date().toISOString().split('T')[0]

  const url = `https://api.worldnewsapi.com/search-news?api-key=${key}&text=${text}&language=en&earliest-publish-date=${sevenDaysAgo}&latest-publish-date=${today}&sort=publish-time&sort-direction=DESC&number=${Math.min(maxResults * 3, 50)}`

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!res.ok) return []

    const data = await res.json() as { news?: RawArticle[] }
    if (!data.news) return []

    const queryWords = new Set(
      query.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2)
    )

    return data.news
      .filter((a) => {
        if (!a.title || !a.url) return false
        const titleLower = a.title.toLowerCase()
        const matched = [...queryWords].filter((w) => titleLower.includes(w)).length
        return matched >= Math.min(2, queryWords.size)
      })
      .slice(0, maxResults)
      .map((a) => ({
        id: a.id,
        title: a.title,
        text: (a.text ?? '').slice(0, 500),
        summary: a.summary,
        url: a.url,
        image: a.image,
        publish_date: a.publish_date ?? new Date().toISOString(),
        authors: a.authors ?? [],
        language: a.language ?? 'en',
        source_country: a.source_country ?? '',
        sentiment: a.sentiment ?? 0,
        category: a.category,
      }))
  } catch {
    return []
  }
}
