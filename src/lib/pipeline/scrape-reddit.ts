import type { ScrapedPost } from './types'

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

const PRIMARY_SUBS = ['lebanon', 'Lebanese']
const SECONDARY_SUBS = ['arabs', 'middleeast', 'worldnews', 'geopolitics']

export async function scrapeRedditForPoll(
  queries: string[],
  limit = 60,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()

  // Search each query in primary subs (sequential to avoid rate limits)
  for (const query of queries) {
    for (const sub of PRIMARY_SUBS) {
      const results = await searchSub(sub, query, 15, seen)
      posts.push(...results)
      await sleep(800)
    }
  }

  // Combined query in secondary subs
  const combined = queries.join(' OR ')
  for (const sub of SECONDARY_SUBS) {
    const results = await searchSub(sub, combined, 10, seen)
    posts.push(...results)
    await sleep(800)
  }

  // Grab top comments from matching hot posts in r/lebanon
  await scrapeComments(queries, posts, seen)

  console.log(`[Reddit] ${posts.length} posts for queries: ${queries[0]?.slice(0, 30)}...`)
  return posts
}

async function searchSub(
  sub: string,
  query: string,
  limit: number,
  seen: Set<string>,
): Promise<ScrapedPost[]> {
  const local: ScrapedPost[] = []
  try {
    const url = `https://www.reddit.com/r/${sub}/search.json?q=${encodeURIComponent(query)}&sort=relevance&limit=${limit}&restrict_sr=on&t=year`
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(10000),
    })

    if (!res.ok) return local

    const data = await res.json()
    for (const child of data?.data?.children ?? []) {
      const p = child?.data
      if (!p?.id || seen.has(p.id)) continue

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

async function scrapeComments(
  queries: string[],
  posts: ScrapedPost[],
  seen: Set<string>,
) {
  try {
    await sleep(1500)
    const hotRes = await fetch('https://www.reddit.com/r/lebanon/hot.json?limit=15', {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(10000),
    })
    if (!hotRes.ok) return

    const hotData = await hotRes.json()
    const queryWords = queries.flatMap((q) => q.toLowerCase().split(/\s+/)).filter((w) => w.length > 3)

    const matching = (hotData?.data?.children ?? [])
      .filter((c: { data?: { title?: string } }) => {
        const title = (c.data?.title ?? '').toLowerCase()
        return queryWords.some((w) => title.includes(w))
      })
      .slice(0, 3)

    for (const c of matching) {
      await sleep(1500)
      try {
        const cRes = await fetch(
          `https://www.reddit.com/r/lebanon/comments/${c.data.id}.json?sort=top&limit=10`,
          { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) },
        )
        if (!cRes.ok) continue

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
    }
  } catch {
    // skip
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
