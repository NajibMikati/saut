/**
 * API Direct — unified social media search across Twitter, Reddit, LinkedIn, Forums.
 * Replaces separate X API and supplements Reddit public JSON.
 * Docs: https://apidirect.io/
 */

const API_KEY = process.env.API_DIRECT_KEY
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

export async function searchTwitter(query: string, maxResults = 30): Promise<ApiDirectPost[]> {
  const posts = await searchPlatform('twitter', query, 'most_recent')
  return posts.slice(0, maxResults)
}

export async function searchRedditAD(query: string, maxResults = 30): Promise<ApiDirectPost[]> {
  const posts = await searchPlatform('reddit', query, 'relevance')
  return posts.slice(0, maxResults)
}

export async function searchLinkedIn(query: string, maxResults = 15): Promise<ApiDirectPost[]> {
  const posts = await searchPlatform('linkedin', query, 'most_recent')
  return posts.slice(0, maxResults)
}

export async function searchForums(query: string, maxResults = 15): Promise<ApiDirectPost[]> {
  const posts = await searchPlatform('forums', query, 'relevance')
  return posts.slice(0, maxResults)
}

/**
 * Unified multi-platform search: hits Twitter + Reddit + Forums in parallel.
 * Returns posts tagged with their platform.
 */
export async function searchAllPlatforms(
  query: string,
  limits: Partial<Record<Platform, number>> = {},
): Promise<ApiDirectPost[]> {
  if (!API_KEY) return []

  const twitterLimit = limits.twitter ?? 25
  const redditLimit = limits.reddit ?? 20
  const forumLimit = limits.forums ?? 10

  const [twitter, reddit, forums] = await Promise.allSettled([
    searchTwitter(query, twitterLimit),
    searchRedditAD(query, redditLimit),
    searchForums(query, forumLimit),
  ])

  const all: ApiDirectPost[] = []
  if (twitter.status === 'fulfilled') all.push(...twitter.value)
  if (reddit.status === 'fulfilled') all.push(...reddit.value)
  if (forums.status === 'fulfilled') all.push(...forums.value)

  console.log(`[apidirect] query="${query}" twitter=${twitter.status === 'fulfilled' ? twitter.value.length : 'FAIL'} reddit=${reddit.status === 'fulfilled' ? reddit.value.length : 'FAIL'} forums=${forums.status === 'fulfilled' ? forums.value.length : 'FAIL'}`)

  return all
}

export function isEnabled(): boolean {
  return !!API_KEY
}
