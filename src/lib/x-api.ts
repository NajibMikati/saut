const BEARER_TOKEN = process.env.X_BEARER_TOKEN

export interface XTweet {
  id: string
  text: string
  author_name: string
  author_handle: string
  author_avatar: string
  engagement: number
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

function buildQuery(topic: string): string {
  const cleaned = topic
    .replace(/["""'']/g, '')
    .replace(/[?!.,:;]/g, '')
    .trim()

  const words = cleaned.split(/\s+/).filter((w) => w.length > 3)
  const keywords = words.slice(0, 4).join(' ')

  return `${keywords} -is:retweet -is:reply lang:en`
}

export async function searchTweets(topic: string, maxResults = 10): Promise<XTweet[]> {
  if (!BEARER_TOKEN) return []

  const query = buildQuery(topic)
  const params = new URLSearchParams({
    query,
    max_results: String(Math.min(maxResults, 100)),
    'tweet.fields': 'created_at,public_metrics,author_id',
    expansions: 'author_id',
    'user.fields': 'name,username,profile_image_url',
  })

  try {
    const res = await fetch(`https://api.twitter.com/2/tweets/search/recent?${params}`, {
      headers: { Authorization: `Bearer ${BEARER_TOKEN}` },
    })

    if (!res.ok) {
      const errBody = await res.text()
      console.error(`X API error ${res.status}: ${errBody}`)
      return []
    }

    const data = (await res.json()) as TwitterSearchResponse
    if (!data.data || data.data.length === 0) return []

    const usersById = new Map<string, TwitterUser>()
    for (const u of data.includes?.users ?? []) {
      usersById.set(u.id, u)
    }

    return data.data.map((tweet) => {
      const user = usersById.get(tweet.author_id)
      const metrics = tweet.public_metrics
      const engagement = metrics
        ? metrics.like_count + metrics.retweet_count + metrics.reply_count + metrics.quote_count
        : 0

      return {
        id: tweet.id,
        text: tweet.text,
        author_name: user?.name ?? 'Unknown',
        author_handle: `@${user?.username ?? 'unknown'}`,
        author_avatar: user?.profile_image_url ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'U')}&background=111111&color=fff`,
        engagement,
        created_at: tweet.created_at ?? new Date().toISOString(),
      }
    })
  } catch (err) {
    console.error('X API search failed:', err)
    return []
  }
}
