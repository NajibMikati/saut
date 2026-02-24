export interface BlueskyPost {
  uri: string
  cid: string
  text: string
  author_name: string
  author_handle: string
  author_avatar: string
  likes: number
  reposts: number
  replies: number
  engagement: number
  created_at: string
}

/**
 * Search Bluesky for public posts using the open AT Protocol API.
 * No API key or auth needed.
 */
export async function searchBluesky(topic: string, maxResults = 15): Promise<BlueskyPost[]> {
  const keywords = topic
    .replace(/["""''?!.,:;()]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 5)
    .join(' ')

  if (!keywords) return []

  const q = encodeURIComponent(keywords)
  const url = `https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${q}&limit=${Math.min(maxResults * 2, 25)}&sort=top`

  let data: BskySearchResponse
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return []
    data = (await res.json()) as BskySearchResponse
  } catch {
    return []
  }

  return (data.posts ?? [])
    .map((p) => {
      const text = (p.record as BskyRecord)?.text ?? ''
      const likes = p.likeCount ?? 0
      const reposts = p.repostCount ?? 0
      const replies = p.replyCount ?? 0

      return {
        uri: p.uri,
        cid: p.cid,
        text,
        author_name: p.author?.displayName || p.author?.handle || 'Unknown',
        author_handle: `@${p.author?.handle ?? 'unknown'}`,
        author_avatar: p.author?.avatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(p.author?.displayName ?? 'U')}&background=0085ff&color=fff`,
        likes,
        reposts,
        replies,
        engagement: likes + reposts + replies,
        created_at: (p.record as BskyRecord)?.createdAt ?? p.indexedAt ?? new Date().toISOString(),
      }
    })
    .filter((p) => {
      if (p.text.length < 20) return false
      if (p.engagement < 1) return false
      return true
    })
    .sort((a, b) => b.engagement - a.engagement)
    .slice(0, maxResults)
}

interface BskyRecord {
  text?: string
  createdAt?: string
}

interface BskySearchResponse {
  posts?: Array<{
    uri: string
    cid: string
    author: {
      did: string
      handle: string
      displayName?: string
      avatar?: string
    }
    record: unknown
    likeCount?: number
    repostCount?: number
    replyCount?: number
    indexedAt?: string
  }>
}
