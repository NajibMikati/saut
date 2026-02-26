/**
 * NewsData.io — global news with 92K+ sources and built-in sentiment.
 * Free tier: 200 credits/day (10 articles per credit).
 *
 * Docs: https://newsdata.io/documentation
 */

import { flags } from './flags'

export interface NewsDataArticle {
  article_id: string
  title: string
  description: string | null
  link: string
  source_name: string
  source_icon: string | null
  image_url: string | null
  published_at: string
  sentiment: string | null       // "positive" | "negative" | "neutral"
  country: string[]
  category: string[]
  duplicate: boolean
}

interface RawArticle {
  article_id: string
  title: string
  description: string | null
  link: string
  source_name: string
  source_icon: string | null
  image_url: string | null
  pubDate: string
  sentiment: string | null
  country: string[] | null
  category: string[] | null
  duplicate: boolean
}

export async function searchNewsData(query: string, maxResults = 10, country?: string): Promise<NewsDataArticle[]> {
  if (!flags.newsdata) return []

  const key = process.env.NEWSDATA_KEY!
  const q = encodeURIComponent(query.slice(0, 100))
  const countryParam = country ? `&country=${country}` : ''
  const url = `https://newsdata.io/api/1/latest?apikey=${key}&q=${q}&language=en${countryParam}&size=${Math.min(maxResults, 50)}`

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!res.ok) return []

    const data = await res.json() as { status: string; results?: RawArticle[] }
    if (data.status !== 'success' || !data.results) return []

    const queryWords = new Set(
      query.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2)
    )

    return data.results
      .filter((a) => {
        if (!a.title || !a.link || a.duplicate) return false
        const titleLower = a.title.toLowerCase()
        const matched = [...queryWords].filter((w) => titleLower.includes(w)).length
        return matched >= Math.min(2, queryWords.size)
      })
      .slice(0, maxResults)
      .map((a) => ({
        article_id: a.article_id,
        title: a.title,
        description: a.description,
        link: a.link,
        source_name: a.source_name ?? 'Unknown',
        source_icon: a.source_icon,
        image_url: a.image_url,
        published_at: a.pubDate ?? new Date().toISOString(),
        sentiment: a.sentiment,
        country: a.country ?? [],
        category: a.category ?? [],
        duplicate: a.duplicate,
      }))
  } catch {
    return []
  }
}
