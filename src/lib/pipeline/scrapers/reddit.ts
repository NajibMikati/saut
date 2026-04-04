import type { ScrapedPost } from '../types'
import { isMediaOrBot, isOpinionContent } from '../filters/account-filter'

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  Accept: 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
}

const REDLIB_INSTANCES = [
  'https://redlib.catsarch.com',
  'https://safereddit.com',
  'https://redlib.tux.pizza',
]

async function redditFetch(path: string, timeout = 6000): Promise<Response | null> {
  // Try reddit.com first
  try {
    const res = await fetch(`https://www.reddit.com${path}`, {
      headers: HEADERS,
      signal: AbortSignal.timeout(timeout),
    })
    if (res.ok) return res
    if (res.status !== 403) return res
  } catch { /* fall through */ }

  // Reddit blocked (403 from Vercel IPs) — try Redlib instances
  for (const instance of REDLIB_INSTANCES) {
    try {
      const res = await fetch(`${instance}${path}`, {
        headers: HEADERS,
        signal: AbortSignal.timeout(timeout),
      })
      if (res.ok) {
        console.log(`[Reddit] Using Redlib: ${instance}`)
        return res
      }
    } catch { continue }
  }
  return null
}

export async function scrapeReddit(
  subreddits: string[],
  queries: string[],
  maxPerQuery = 20,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let reqCount = 0
  const MAX_REQS = 16
  const postIdsForComments: { sub: string; id: string; title: string }[] = []

  for (const sub of subreddits.slice(0, 4)) {
    for (const query of queries.slice(0, 3)) {
      if (reqCount >= MAX_REQS) break
      try {
        const res = await redditFetch(`/r/${sub}/search.json?q=${encodeURIComponent(query)}&sort=new&limit=${maxPerQuery}&restrict_sr=on&t=month`)
        reqCount++

        if (!res || !res.ok) {
          if (res) console.warn(`[Reddit] r/${sub} q="${query}" status ${res.status}`)
          if (!res || res.status === 429) break
          continue
        }

        for (const child of (await res.json())?.data?.children ?? []) {
          const p = child.data
          if (seen.has(p.id)) continue
          seen.add(p.id)

          // Collect post for comment scraping if it has discussion
          if ((p.num_comments ?? 0) >= 5) {
            postIdsForComments.push({ sub, id: p.id, title: p.title ?? '' })
          }

          const text = p.selftext?.length > 50 ? p.selftext : p.title
          if (text.length < 30 || text === '[removed]' || text === '[deleted]') continue
          const author = p.author ?? 'Anonymous'
          if (isMediaOrBot(author, author)) continue
          if (!isOpinionContent(text)) continue
          posts.push({
            externalId: `reddit_${p.id}`, platform: 'reddit',
            authorName: p.author ?? 'Anonymous',
            authorHandle: p.author ? `u/${p.author}` : 'u/anonymous',
            content: text.slice(0, 1500),
            engagement: (p.score ?? 0) + (p.num_comments ?? 0),
            externalUrl: `https://reddit.com${p.permalink ?? `/r/${sub}/comments/${p.id}`}`,
            postedAt: new Date((p.created_utc ?? 0) * 1000).toISOString(),
          })
        }
        await sleep(400)
      } catch (e) {
        console.error(`[Reddit] r/${sub} q="${query}":`, (e as Error).message?.slice(0, 80))
      }
    }
    if (reqCount >= MAX_REQS) break
  }

  // Scrape COMMENTS from top discussion posts — this is where real opinions live
  const commentPosts = postIdsForComments
    .sort((a, b) => b.title.length - a.title.length)
    .slice(0, 6)

  for (const cp of commentPosts) {
    if (reqCount >= MAX_REQS) break
    try {
      await sleep(400)
      const commRes = await redditFetch(`/r/${cp.sub}/comments/${cp.id}.json?sort=top&limit=15`)
      reqCount++
      if (!commRes || !commRes.ok) continue

      const json = await commRes.json()
      for (const c of (json?.[1]?.data?.children ?? [])) {
        const cm = c.data
        if (!cm?.body || cm.body.length < 40 || cm.body === '[deleted]' || cm.body === '[removed]' || seen.has(cm.id)) continue
        if (isMediaOrBot(cm.author ?? '', cm.author ?? '')) continue
        if (!isOpinionContent(cm.body)) continue
        seen.add(cm.id)
        posts.push({
          externalId: `reddit_c_${cm.id}`, platform: 'reddit',
          authorName: cm.author ?? 'Anonymous',
          authorHandle: cm.author ? `u/${cm.author}` : 'u/anonymous',
          content: cm.body.slice(0, 1500),
          engagement: cm.score ?? 0,
          externalUrl: `https://reddit.com/r/${cp.sub}/comments/${cp.id}/_/${cm.id}`,
          postedAt: new Date((cm.created_utc ?? 0) * 1000).toISOString(),
        })
      }
    } catch (e) {
      console.error(`[Reddit] comments r/${cp.sub}/${cp.id}:`, (e as Error).message?.slice(0, 80))
    }
  }

  console.log(`[Reddit] ${posts.length} posts (${reqCount} reqs, ${commentPosts.length} comment threads)`)
  return posts
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
