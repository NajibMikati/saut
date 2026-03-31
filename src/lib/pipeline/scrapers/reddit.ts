import type { ScrapedPost } from '../types'
import { isMediaOrBot, isOpinionContent } from '../filters/account-filter'

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  Accept: 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
}

export async function scrapeReddit(
  subreddits: string[],
  queries: string[],
  maxPerQuery = 20,
): Promise<ScrapedPost[]> {
  const posts: ScrapedPost[] = []
  const seen = new Set<string>()
  let reqCount = 0
  const MAX_REQS = 12

  for (const sub of subreddits.slice(0, 3)) {
    for (const query of queries.slice(0, 3)) {
      if (reqCount >= MAX_REQS) break
      try {
        const url = `https://www.reddit.com/r/${sub}/search.json?q=${encodeURIComponent(query)}&sort=new&limit=${maxPerQuery}&restrict_sr=on&t=month`
        const res = await fetch(url, {
          headers: HEADERS,
          signal: AbortSignal.timeout(6000),
        })
        reqCount++

        if (!res.ok) {
          console.warn(`[Reddit] r/${sub} q="${query}" status ${res.status}`)
          if (res.status === 429 || res.status === 403) break
          continue
        }

        for (const child of (await res.json())?.data?.children ?? []) {
          const p = child.data
          if (seen.has(p.id)) continue
          seen.add(p.id)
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
        await sleep(500)
      } catch (e) {
        console.error(`[Reddit] r/${sub} q="${query}":`, (e as Error).message?.slice(0, 80))
      }
    }
    if (reqCount >= MAX_REQS) break

    // Comments from top hot post (only first 2 subs)
    if (subreddits.indexOf(sub) < 2 && reqCount < MAX_REQS) {
      try {
        const hotRes = await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=3`, {
          headers: HEADERS, signal: AbortSignal.timeout(6000),
        })
        reqCount++
        if (hotRes.ok) {
          for (const child of ((await hotRes.json())?.data?.children ?? []).slice(0, 2)) {
            if (reqCount >= MAX_REQS) break
            const title = child.data.title?.toLowerCase() ?? ''
            if (!queries.some((q) => q.split(' ').some((w) => w.length > 3 && title.includes(w.toLowerCase())))) continue
            await sleep(500)
            const commRes = await fetch(
              `https://www.reddit.com/r/${sub}/comments/${child.data.id}.json?sort=top&limit=8`,
              { headers: HEADERS, signal: AbortSignal.timeout(6000) },
            )
            reqCount++
            if (!commRes.ok) continue
            for (const c of (await commRes.json())?.[1]?.data?.children ?? []) {
              const cm = c.data
              if (!cm.body || cm.body.length < 40 || cm.body === '[deleted]' || seen.has(cm.id)) continue
              if (isMediaOrBot(cm.author ?? '', cm.author ?? '')) continue
              if (!isOpinionContent(cm.body)) continue
              seen.add(cm.id)
              posts.push({
                externalId: `reddit_c_${cm.id}`, platform: 'reddit',
                authorName: cm.author ?? 'Anonymous',
                authorHandle: cm.author ? `u/${cm.author}` : 'u/anonymous',
                content: cm.body.slice(0, 1500), engagement: cm.score ?? 0,
                externalUrl: `https://reddit.com/r/${sub}/comments/${child.data.id}/_/${cm.id}`,
                postedAt: new Date((cm.created_utc ?? 0) * 1000).toISOString(),
              })
            }
          }
        }
      } catch (e) {
        console.error(`[Reddit] comments r/${sub}:`, (e as Error).message?.slice(0, 80))
      }
    }
    await sleep(800)
  }

  console.log(`[Reddit] ${posts.length} posts (${reqCount} reqs)`)
  return posts
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
