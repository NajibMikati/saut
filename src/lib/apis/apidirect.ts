/**
 * API Direct — unified social media search across Twitter, Reddit, LinkedIn, Forums.
 * Replaces separate X API and supplements Reddit public JSON.
 * Docs: https://apidirect.io/
 */

/* Kill-switch: set to true to stop all API Direct calls and prevent charges
 * while the project is paused. Set back to false to re-enable. */
const DISABLED = true

const API_KEY = DISABLED ? undefined : process.env.API_DIRECT_KEY
const BASE = 'https://apidirect.io/v1'

export interface ApiDirectPost {
  title: string
  url: string
  date: string
  author: string
  source: string
  snippet: string
  likes?: number
  retweets?: number
  views?: number
  replies?: number
  subreddit?: string
  domain?: string
  comments?: number
}

interface ApiDirectResponse {
  posts: ApiDirectPost[]
  page: number
  count: number
}

type Platform = 'twitter' | 'reddit' | 'linkedin' | 'forums' | 'news'

async function searchPlatform(
  platform: Platform,
  query: string,
  sortBy: 'most_recent' | 'relevance' = 'most_recent',
  page = 1,
): Promise<ApiDirectPost[]> {
  if (!API_KEY) return []

  const endpoint = platform === 'twitter' ? 'twitter/posts'
    : platform === 'reddit' ? 'reddit/posts'
    : platform === 'linkedin' ? 'linkedin/posts'
    : platform === 'forums' ? 'forums/posts'
    : 'news/posts'

  const params = new URLSearchParams({
    query,
    sort_by: sortBy,
    page: String(page),
  })

  try {
    const res = await fetch(`${BASE}/${endpoint}?${params}`, {
      headers: { 'X-API-Key': API_KEY },
      signal: AbortSignal.timeout(12000),
    })

    if (!res.ok) {
      console.log(`[apidirect] ${platform} ${res.status}: ${await res.text().catch(() => '')}`)
      return []
    }

    const data = (await res.json()) as ApiDirectResponse
    return data.posts ?? []
  } catch (err) {
    console.log(`[apidirect] ${platform} error:`, err)
    return []
  }
}

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function cleanPosts(posts: ApiDirectPost[]): ApiDirectPost[] {
  return posts.map((p) => ({
    ...p,
    title: p.title ? stripHtml(p.title) : p.title,
    snippet: p.snippet ? stripHtml(p.snippet) : p.snippet,
  }))
}

function filterRecent(posts: ApiDirectPost[]): ApiDirectPost[] {
  const cutoff = Date.now() - MAX_AGE_MS
  return posts.filter((p) => {
    if (!p.date) return true
    const ts = new Date(p.date).getTime()
    if (isNaN(ts)) return true
    return ts >= cutoff
  })
}

export async function searchTwitter(query: string, maxResults = 30): Promise<ApiDirectPost[]> {
  const [p1, p2] = await Promise.all([
    searchPlatform('twitter', query, 'relevance', 1),
    searchPlatform('twitter', query, 'most_recent', 1),
  ])
  const seen = new Set<string>()
  const merged = [...p1, ...p2].filter((p) => {
    if (seen.has(p.url)) return false
    seen.add(p.url)
    return true
  })
  return cleanPosts(filterRecent(merged)).slice(0, maxResults)
}

export async function searchRedditAD(query: string, maxResults = 30): Promise<ApiDirectPost[]> {
  const [p1, p2] = await Promise.all([
    searchPlatform('reddit', query, 'relevance', 1),
    searchPlatform('reddit', query, 'most_recent', 1),
  ])
  const seen = new Set<string>()
  const merged = [...p1, ...p2].filter((p) => {
    if (seen.has(p.url)) return false
    seen.add(p.url)
    return true
  })
  return cleanPosts(filterRecent(merged)).slice(0, maxResults)
}

export async function searchLinkedIn(query: string, maxResults = 15): Promise<ApiDirectPost[]> {
  const posts = await searchPlatform('linkedin', query, 'most_recent')
  return cleanPosts(filterRecent(posts)).slice(0, maxResults)
}

export async function searchForums(query: string, maxResults = 15): Promise<ApiDirectPost[]> {
  const posts = await searchPlatform('forums', query, 'relevance')
  return cleanPosts(filterRecent(posts)).slice(0, maxResults)
}

export interface PlatformResults {
  twitter: ApiDirectPost[]
  reddit: ApiDirectPost[]
  forums: ApiDirectPost[]
}

/**
 * Multi-platform search: hits Twitter + Reddit + Forums in parallel.
 * Returns results separated by platform so callers can tag them correctly.
 */
export async function searchAllPlatforms(
  query: string,
  limits: Partial<Record<Platform, number>> = {},
): Promise<PlatformResults> {
  if (!API_KEY) return { twitter: [], reddit: [], forums: [] }

  const twitterLimit = limits.twitter ?? 25
  const redditLimit = limits.reddit ?? 20
  const forumLimit = limits.forums ?? 10

  const [twitter, reddit, forums] = await Promise.allSettled([
    searchTwitter(query, twitterLimit),
    searchRedditAD(query, redditLimit),
    searchForums(query, forumLimit),
  ])

  const result: PlatformResults = {
    twitter: twitter.status === 'fulfilled' ? twitter.value : [],
    reddit: reddit.status === 'fulfilled' ? reddit.value : [],
    forums: forums.status === 'fulfilled' ? forums.value : [],
  }

  console.log(`[apidirect] query="${query}" twitter=${result.twitter.length} reddit=${result.reddit.length} forums=${result.forums.length}`)

  return result
}

export interface ApiDirectYouTubeVideo {
  title: string
  url: string
  description?: string
  channel?: string
  channel_url?: string
  thumbnail?: string
  published_at?: string
  views?: number
  likes?: number
}

export async function searchYouTube(
  query: string,
  opts: { limit?: number; country?: string } = {},
): Promise<ApiDirectYouTubeVideo[]> {
  if (!API_KEY) return []
  const params = new URLSearchParams({ query, sort_by: 'most_recent' })
  if (opts.limit) params.set('limit', String(opts.limit))
  if (opts.country) params.set('country', opts.country)

  try {
    const res = await fetch(`${BASE}/youtube/videos?${params}`, {
      headers: { 'X-API-Key': API_KEY },
      signal: AbortSignal.timeout(12000),
    })
    if (!res.ok) {
      console.warn(`[YouTube/AD] "${query}" status ${res.status}`)
      return []
    }
    const data = (await res.json()) as { results?: ApiDirectYouTubeVideo[]; videos?: ApiDirectYouTubeVideo[] }
    return data.results ?? data.videos ?? []
  } catch (err) {
    console.log(`[YouTube/AD] "${query}" error:`, (err as Error).message?.slice(0, 80))
    return []
  }
}

export interface ApiDirectArticle {
  title: string
  url: string
  snippet: string
  domain: string
  published_datetime_utc: string
  photo_url?: string
  authors?: string[]
}

interface ApiDirectNewsResponse {
  articles: ApiDirectArticle[]
}

export async function searchNews(query: string, maxResults = 10): Promise<ApiDirectArticle[]> {
  if (!API_KEY) return []

  const params = new URLSearchParams({
    query,
    sort_by: 'most_recent',
  })

  try {
    const res = await fetch(`${BASE}/news/articles?${params}`, {
      headers: { 'X-API-Key': API_KEY },
      signal: AbortSignal.timeout(12000),
    })

    if (!res.ok) return []

    const data = (await res.json()) as ApiDirectNewsResponse
    const articles = data.articles ?? []

    const cutoff = Date.now() - MAX_AGE_MS
    return articles
      .filter((a) => {
        if (!a.published_datetime_utc) return true
        const ts = new Date(a.published_datetime_utc).getTime()
        return !isNaN(ts) && ts >= cutoff
      })
      .slice(0, maxResults)
  } catch {
    return []
  }
}

export function isEnabled(): boolean {
  return !!API_KEY
}
