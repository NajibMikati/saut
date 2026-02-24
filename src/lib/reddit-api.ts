export interface RedditPost {
  id: string
  title: string
  selftext: string
  author: string
  subreddit: string
  score: number
  num_comments: number
  permalink: string
  created_utc: number
}

/**
 * Search Reddit for relevant posts using public JSON endpoints.
 * No API key or OAuth needed.
 */
export async function searchReddit(topic: string, maxResults = 15): Promise<RedditPost[]> {
  const keywords = topic
    .replace(/["""''?!.,:;()]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 5)
    .join(' ')

  if (!keywords) return []

  const q = encodeURIComponent(keywords)
  const url = `https://www.reddit.com/search.json?q=${q}&sort=relevance&t=week&limit=${Math.min(maxResults * 2, 50)}`

  let data: RedditSearchResponse
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Saut/1.0 (opinion platform)' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return []
    data = (await res.json()) as RedditSearchResponse
  } catch {
    return []
  }

  const posts = (data?.data?.children ?? [])
    .map((c) => c.data)
    .filter((p): p is RedditListingPost => {
      if (!p || p.over_18 || p.removed_by_category) return false
      // Need meaningful text content (not just a link or image post)
      const text = p.selftext || p.title
      if (text.length < 20) return false
      if (p.score < 2) return false
      if (p.author === '[deleted]' || p.author === 'AutoModerator') return false
      return true
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)

  return posts.map((p) => ({
    id: p.id,
    title: p.title,
    selftext: p.selftext.slice(0, 400),
    author: p.author,
    subreddit: p.subreddit_name_prefixed,
    score: p.score,
    num_comments: p.num_comments,
    permalink: `https://reddit.com${p.permalink}`,
    created_utc: p.created_utc,
  }))
}

interface RedditListingPost {
  id: string
  title: string
  selftext: string
  author: string
  subreddit_name_prefixed: string
  score: number
  num_comments: number
  permalink: string
  created_utc: number
  over_18: boolean
  removed_by_category?: string
}

interface RedditSearchResponse {
  data?: {
    children: Array<{ data: RedditListingPost }>
  }
}
