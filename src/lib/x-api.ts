const BEARER_TOKEN = process.env.X_BEARER_TOKEN

export interface XTweet {
  id: string
  text: string
  author_name: string
  author_handle: string
  author_avatar: string
  engagement: number
  likes: number
  retweets: number
  replies: number
  created_at: string
}

interface TwitterUser {
  id: string
  name: string
  username: string
  profile_image_url?: string
}

interface TwitterTweet {
  id: string
  text: string
  author_id: string
  created_at?: string
  public_metrics?: {
    retweet_count: number
    reply_count: number
    like_count: number
    quote_count: number
  }
}

interface TwitterSearchResponse {
  data?: TwitterTweet[]
  includes?: {
    users?: TwitterUser[]
  }
  meta?: {
    result_count: number
  }
}

async function runSearch(query: string, maxResults: number): Promise<{ tweets: TwitterTweet[]; users: TwitterUser[] }> {
  if (!BEARER_TOKEN) return { tweets: [], users: [] }

  const params = new URLSearchParams({
    query,
    max_results: String(Math.min(maxResults, 100)),
    'tweet.fields': 'created_at,public_metrics,author_id',
    expansions: 'author_id',
    'user.fields': 'name,username,profile_image_url',
  })

  const res = await fetch(`https://api.twitter.com/2/tweets/search/recent?${params}`, {
    headers: { Authorization: `Bearer ${BEARER_TOKEN}` },
  })

  if (!res.ok) return { tweets: [], users: [] }

  const data = (await res.json()) as TwitterSearchResponse
  return {
    tweets: data.data ?? [],
    users: data.includes?.users ?? [],
  }
}

function extractKeywords(topic: string): string[] {
  const stopwords = new Set(['should', 'would', 'could', 'think', 'about', 'their', 'there', 'these', 'those', 'being', 'have', 'been', 'more', 'most', 'some', 'than', 'them', 'then', 'they', 'this', 'what', 'when', 'will', 'with', 'your', 'from', 'that', 'does', 'held', 'prioritize', 'strictly', 'regulated', 'companies', 'invest'])

  return topic
    .replace(/["""''?!.,:;()]/g, '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopwords.has(w))
}

export async function searchTweets(topic: string, maxResults = 30): Promise<XTweet[]> {
  if (!BEARER_TOKEN) return []

  const keywords = extractKeywords(topic)
  if (keywords.length === 0) return []

  const seen = new Set<string>()
  const allTweets: TwitterTweet[] = []
  const allUsers = new Map<string, TwitterUser>()

  // Run 2-3 searches with different keyword combinations for broader coverage
  const queries: string[] = []

  if (keywords.length >= 2) {
    queries.push(`${keywords.slice(0, 3).join(' ')} -is:retweet -is:reply lang:en`)
  }
  if (keywords.length >= 3) {
    queries.push(`${keywords.slice(1, 4).join(' ')} -is:retweet -is:reply lang:en`)
  }
  if (keywords.length >= 1) {
    queries.push(`${keywords[0]} ${keywords[keywords.length - 1] ?? ''} -is:retweet -is:reply lang:en`.trim())
  }

  // Deduplicate queries
  const uniqueQueries = [...new Set(queries)].slice(0, 3)

  for (const q of uniqueQueries) {
    try {
      const perQuery = Math.ceil(maxResults / uniqueQueries.length)
      const { tweets, users } = await runSearch(q, Math.min(perQuery, 50))

      for (const u of users) allUsers.set(u.id, u)
      for (const t of tweets) {
        if (!seen.has(t.id)) {
          seen.add(t.id)
          allTweets.push(t)
        }
      }
    } catch { /* continue with next query */ }
  }

  return allTweets
    .map((tweet) => {
      const user = allUsers.get(tweet.author_id)
      const m = tweet.public_metrics

      return {
        id: tweet.id,
        text: tweet.text,
        author_name: user?.name ?? 'Unknown',
        author_handle: `@${user?.username ?? 'unknown'}`,
        author_avatar: user?.profile_image_url?.replace('_normal', '_bigger') ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'U')}&background=111111&color=fff`,
        engagement: m ? m.like_count + m.retweet_count + m.reply_count + m.quote_count : 0,
        likes: m?.like_count ?? 0,
        retweets: m?.retweet_count ?? 0,
        replies: m?.reply_count ?? 0,
        created_at: tweet.created_at ?? new Date().toISOString(),
      }
    })
    .filter((t) => {
      if (t.text.length < 30) return false
      if (t.text.startsWith('RT ')) return false
      // Drop link-only or promo tweets (>2 URLs)
      const urlCount = (t.text.match(/https?:\/\//g) ?? []).length
      if (urlCount > 2) return false
      // Drop hashtag spam (>4 hashtags)
      const hashCount = (t.text.match(/#/g) ?? []).length
      if (hashCount > 4) return false
      // Require at least 1 engagement signal to filter bot noise
      if (t.engagement < 1) return false
      return true
    })
    .sort((a, b) => b.engagement - a.engagement)
    .slice(0, maxResults)
}
