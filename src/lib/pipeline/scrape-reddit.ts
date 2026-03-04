import type { ScrapedPost } from './types'

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) SAUT-Pipeline/2.0'

const SUBS = ['lebanon', 'Lebanese', 'arabs', 'middleeast', 'worldnews', 'geopolitics', 'economics', 'technology']

export async function scrapeRedditForPoll(
  queries: string[],
  limit = 60,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  const perSub = Math.max(15, Math.ceil(limit / SUBS.length))

  const combined = queries.map((q) => encodeURIComponent(q)).join('+OR+')

  // Search each query individually across key subs, and combined across rest
  const primarySubs = SUBS.slice(0, 3) // lebanon, Lebanese, arabs
  const secondarySubs = SUBS.slice(3)

  const fetches: Promise<ScrapedPost[]>[] = []

  // Individual queries on primary subs for better relevance
  for (const query of queries) {
    for (const sub of primarySubs) {
      fetches.push(searchSub(sub, encodeURIComponent(query), perSub, seen))
    }
  }

  // Combined query on secondary subs
  for (const sub of secondarySubs) {
    fetches.push(searchSub(sub, combined, perSub, seen))
  }

  const results = await Promise.all(fetches)
  for (const group of results) posts.push(...group)

  // Also grab comments from r/lebanon hot posts that match queries
  try {
    const hotRes = await fetch('https://www.reddit.com/r/lebanon/hot.json?limit=15', {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
    })

    if (hotRes.ok) {
      const hotData = await hotRes.json()
      const queryWords = queries.flatMap((q) => q.toLowerCase().split(/\s+/)).filter((w) => w.length > 3)

      const commentFetches = (hotData?.data?.children ?? [])
        .filter((c: { data?: { title?: string } }) => {
          const title = (c.data?.title ?? '').toLowerCase()
          return queryWords.some((w) => title.includes(w))
        })
        .slice(0, 5)
        .map(async (c: { data: { id: string } }) => {
          await sleep(500)
          try {
            const cRes = await fetch(
              `https://www.reddit.com/r/lebanon/comments/${c.data.id}.json?sort=top&limit=10`,
              { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) },
            )
            if (!cRes.ok) return

            const cData = await cRes.json()
            for (const cm of cData?.[1]?.data?.children ?? []) {
              const d = cm?.data
              if (!d?.body || d.body.length < 40 || d.body === '[deleted]' || d.body === '[removed]') continue
              if (seen.has(d.id)) continue
              seen.add(d.id)

              posts.push({
                externalId: `reddit_c_${d.id}`,
                platform: 'Reddit',
                authorName: d.author ?? 'Anonymous',
                authorHandle: d.author ? `u/${d.author}` : 'u/anonymous',
                content: d.body.slice(0, 1000),
                engagement: d.score ?? 0,
                externalUrl: `https://reddit.com/r/lebanon/comments/${c.data.id}/_/${d.id}`,
                postedAt: new Date((d.created_utc ?? 0) * 1000).toISOString(),
              })
            }
          } catch {
            // skip
          }
        })

      await Promise.all(commentFetches)
    }
  } catch {
    // skip hot comments
  }

  return posts
}

async function searchSub(sub: string, query: string, limit: number, seen: Set<string>): Promise<ScrapedPost[]> {
  const local: ScrapedPost[] = []
  try {
    const url = `https://www.reddit.com/r/${sub}/search.json?q=${query}&sort=relevance&limit=${limit}&restrict_sr=on&t=month`
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
    })

    if (res.status === 429) return local
    if (!res.ok) return local

    const data = await res.json()
    for (const child of data?.data?.children ?? []) {
      const p = child?.data
      if (!p || !p.id || seen.has(p.id)) continue

      const text = [p.title, p.selftext].filter(Boolean).join('. ')
      if (text.length < 30) continue

      seen.add(p.id)
      local.push({
        externalId: `reddit_${p.id}`,
        platform: 'Reddit',
        authorName: p.author ?? 'Anonymous',
        authorHandle: p.author ? `u/${p.author}` : 'u/anonymous',
        content: text.slice(0, 1000),
        engagement: (p.score ?? 0) + (p.num_comments ?? 0),
        externalUrl: `https://reddit.com${p.permalink ?? `/r/${sub}/comments/${p.id}`}`,
        postedAt: new Date((p.created_utc ?? 0) * 1000).toISOString(),
      })
    }
  } catch {
    // skip
  }
  return local
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
