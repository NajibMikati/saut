import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  Accept: 'application/json',
}

interface RawPost {
  id: string
  platform: 'reddit' | 'hackernews'
  author: string
  handle: string
  text: string
  engagement: number
  url: string
  postedAt: string
}

// ─── Reddit Scraping ───

async function scrapeRedditSearch(subreddit: string, query: string, limit = 25): Promise<RawPost[]> {
  const posts: RawPost[] = []
  try {
    const url = `https://www.reddit.com/r/${subreddit}/search.json?q=${encodeURIComponent(query)}&sort=relevance&limit=${limit}&restrict_sr=on&t=year`
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) })
    if (!res.ok) { console.warn(`  [Reddit] r/${subreddit} "${query}" → ${res.status}`); return posts }

    const json = await res.json()
    for (const child of json?.data?.children ?? []) {
      const p = child.data
      if (!p.author || p.author === '[deleted]' || p.author === 'AutoModerator') continue
      const text = (p.selftext?.length > 50 ? p.selftext : p.title).slice(0, 1500)
      if (text.length < 30 || text === '[removed]' || text === '[deleted]') continue
      posts.push({
        id: `reddit_${p.id}`,
        platform: 'reddit',
        author: p.author,
        handle: `u/${p.author}`,
        text,
        engagement: (p.score ?? 0) + (p.num_comments ?? 0),
        url: `https://www.reddit.com${p.permalink}`,
        postedAt: new Date((p.created_utc ?? 0) * 1000).toISOString(),
      })
    }
  } catch (e) { console.warn(`  [Reddit] error r/${subreddit} "${query}":`, (e as Error).message?.slice(0, 60)) }
  return posts
}

async function scrapeRedditComments(subreddit: string, postId: string, parentUrl: string): Promise<RawPost[]> {
  const posts: RawPost[] = []
  try {
    const url = `https://www.reddit.com/r/${subreddit}/comments/${postId}.json?sort=top&limit=15`
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) })
    if (!res.ok) return posts

    const json = await res.json()
    for (const c of json?.[1]?.data?.children ?? []) {
      const cm = c.data
      if (!cm.body || cm.body.length < 40 || cm.body === '[deleted]') continue
      if (!cm.author || cm.author === '[deleted]' || cm.author === 'AutoModerator') continue
      posts.push({
        id: `reddit_c_${cm.id}`,
        platform: 'reddit',
        author: cm.author,
        handle: `u/${cm.author}`,
        text: cm.body.slice(0, 1500),
        engagement: cm.score ?? 0,
        url: `https://www.reddit.com/r/${subreddit}/comments/${postId}/_/${cm.id}`,
        postedAt: new Date((cm.created_utc ?? 0) * 1000).toISOString(),
      })
    }
  } catch (e) { console.warn(`  [Reddit] comments error:`, (e as Error).message?.slice(0, 60)) }
  return posts
}

// ─── HackerNews Scraping ───

async function scrapeHN(query: string, limit = 15): Promise<RawPost[]> {
  const posts: RawPost[] = []
  try {
    const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=comment&hitsPerPage=${limit}`
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return posts

    const json = await res.json()
    for (const hit of json.hits ?? []) {
      if (!hit.comment_text || hit.comment_text.length < 40) continue
      const text = hit.comment_text.replace(/<[^>]+>/g, '').slice(0, 1500)
      if (text.length < 40) continue
      posts.push({
        id: `hn_${hit.objectID}`,
        platform: 'hackernews',
        author: hit.author || 'anon',
        handle: hit.author || 'anon',
        text,
        engagement: hit.points ?? 0,
        url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
        postedAt: hit.created_at || new Date().toISOString(),
      })
    }
  } catch (e) { console.warn(`  [HN] error "${query}":`, (e as Error).message?.slice(0, 60)) }
  return posts
}

// ─── AI Classification ───

async function classifyPosts(pollTopic: string, pollOptions: string[], posts: RawPost[]): Promise<Map<string, { stance: string; pollId: string }>> {
  const results = new Map<string, { stance: string; pollId: string }>()
  if (posts.length === 0) return results

  const batchSize = 15
  for (let i = 0; i < posts.length; i += batchSize) {
    const batch = posts.slice(i, i + batchSize)
    const numbered = batch.map((p, idx) => `[${idx}] (${p.platform}) ${p.text.slice(0, 300)}`).join('\n\n')

    try {
      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You classify social media posts for relevance to a specific poll question.
Poll: "${pollTopic}"
Options: ${pollOptions.join(' | ')}

For each post, determine:
1. Is it RELEVANT? (personal opinion about this EXACT topic, not just vaguely related)
2. Stance: "Supportive", "Critical", "Neutral", or "Divided"

STRICT RULES:
- Only personal opinions count. News headlines, official statements, and bot content are NOT relevant.
- The post must specifically address the poll question, not just mention related keywords.

Return JSON: { "results": [{ "idx": number, "relevant": boolean, "stance": string }] }`
          },
          { role: 'user', content: numbered }
        ],
      })

      const parsed = JSON.parse(res.choices[0]?.message?.content ?? '{}')
      for (const r of parsed.results ?? []) {
        if (r.relevant && batch[r.idx]) {
          results.set(batch[r.idx]!.id, { stance: r.stance, pollId: '' })
        }
      }
    } catch (e) { console.warn(`  [AI] classification error:`, (e as Error).message?.slice(0, 60)) }
  }

  return results
}

// ─── Query Generation ───

const REDDIT_QUERIES: Record<string, { subs: string[]; queries: string[] }> = {
  'lebanon': { subs: ['lebanon', 'lebanese', 'arabs', 'middleeast'], queries: [] },
  'beirut': { subs: ['lebanon', 'beirut'], queries: [] },
  'banking': { subs: ['lebanon', 'economics', 'banking'], queries: ['lebanon bank', 'lebanese deposits'] },
  'corruption': { subs: ['lebanon', 'worldnews'], queries: ['lebanon corruption'] },
  'hezbollah': { subs: ['lebanon', 'worldnews', 'geopolitics'], queries: ['hezbollah lebanon'] },
  'electricity': { subs: ['lebanon', 'infrastructure'], queries: ['lebanon electricity power'] },
  'refugees': { subs: ['lebanon', 'syrianrefugees', 'worldnews'], queries: ['syria refugees lebanon'] },
  'ceasefire': { subs: ['lebanon', 'worldnews', 'geopolitics'], queries: ['lebanon israel ceasefire'] },
  'education': { subs: ['lebanon', 'education'], queries: ['lebanon education schools'] },
  'healthcare': { subs: ['lebanon'], queries: ['lebanon hospital healthcare'] },
  'telecom': { subs: ['lebanon', 'technology'], queries: ['lebanon internet telecom'] },
  'water': { subs: ['lebanon', 'environment'], queries: ['lebanon water crisis'] },
  'elections': { subs: ['lebanon', 'arabs'], queries: ['lebanon elections voting'] },
  'diaspora': { subs: ['lebanon', 'lebanese'], queries: ['lebanese diaspora voting'] },
  'judiciary': { subs: ['lebanon'], queries: ['lebanon judiciary courts'] },
  'currency': { subs: ['lebanon', 'economics'], queries: ['lebanese lira dollar'] },
  'port': { subs: ['lebanon', 'worldnews'], queries: ['beirut port explosion rebuild'] },
  'imf': { subs: ['lebanon', 'economics'], queries: ['lebanon imf deal'] },
  'decentralize': { subs: ['lebanon'], queries: ['lebanon decentralize governance'] },
  'brain drain': { subs: ['lebanon', 'lebanese'], queries: ['lebanon brain drain youth'] },
  'sovereignty': { subs: ['lebanon', 'geopolitics'], queries: ['lebanon sovereignty'] },
  'gulf': { subs: ['dubai', 'saudiarabia', 'technology'], queries: ['gulf tech hub'] },
  'iran': { subs: ['worldnews', 'geopolitics'], queries: ['iran nuclear'] },
  'palestine': { subs: ['worldnews', 'geopolitics', 'arabs'], queries: ['palestine UN recognition'] },
  'saudi': { subs: ['saudiarabia', 'worldnews'], queries: ['saudi vision 2030'] },
}

function getQueryConfig(topic: string): { subs: string[]; queries: string[] } {
  const lower = topic.toLowerCase()
  for (const [key, config] of Object.entries(REDDIT_QUERIES)) {
    if (lower.includes(key)) return config
  }
  const words = lower.split(/\s+/).filter(w => w.length > 4).slice(0, 3)
  return { subs: ['lebanon', 'worldnews'], queries: [words.join(' ')] }
}

// ─── Main ───

async function run() {
  console.log('=== Scraping Reddit + HackerNews for Lebanon Polls ===\n')

  const { data: polls } = await sb.from('polls').select('id, topic, region')
  if (!polls?.length) { console.log('No polls'); return }

  const lbPolls = polls.filter(p => p.region === 'Lebanon' || p.region === 'Middle East')
  console.log(`Processing ${lbPolls.length} polls\n`)

  let totalInserted = 0

  for (const poll of lbPolls) {
    console.log(`\n── ${poll.topic.slice(0, 65)}`)

    const { data: opts } = await sb.from('poll_options').select('name').eq('poll_id', poll.id)
    const optionNames = (opts ?? []).map(o => o.name)

    const { data: existingVoices } = await sb
      .from('poll_voices')
      .select('external_id, platform')
      .eq('poll_id', poll.id)

    const existingIds = new Set((existingVoices ?? []).map(v => v.external_id))
    const existingReddit = (existingVoices ?? []).filter(v => v.platform === 'reddit').length
    const existingHN = (existingVoices ?? []).filter(v => v.platform === 'hackernews').length
    console.log(`  Existing: ${existingReddit} reddit, ${existingHN} HN`)

    const config = getQueryConfig(poll.topic)
    const allPosts: RawPost[] = []

    // Reddit: search + comments
    const topicWords = poll.topic.toLowerCase().split(/\s+/).filter(w => w.length > 4).slice(0, 4).join(' ')
    const searchQueries = [...config.queries, topicWords].filter(Boolean)

    for (const sub of config.subs.slice(0, 3)) {
      for (const query of searchQueries.slice(0, 2)) {
        const posts = await scrapeRedditSearch(sub, query, 15)
        const newPosts = posts.filter(p => !existingIds.has(p.id))
        allPosts.push(...newPosts)
        console.log(`  [Reddit] r/${sub} "${query}" → ${posts.length} posts (${newPosts.length} new)`)

        // Get comments from the top post if it has them
        if (posts.length > 0) {
          const topPost = posts[0]!
          const postIdMatch = topPost.url.match(/\/comments\/(\w+)/)
          if (postIdMatch) {
            await sleep(600)
            const comments = await scrapeRedditComments(sub, postIdMatch[1]!, topPost.url)
            const newComments = comments.filter(c => !existingIds.has(c.id))
            allPosts.push(...newComments)
            if (newComments.length > 0) console.log(`  [Reddit] + ${newComments.length} comments`)
          }
        }
        await sleep(800)
      }
    }

    // HackerNews
    for (const query of searchQueries.slice(0, 2)) {
      const hnPosts = await scrapeHN(query, 10)
      const newHN = hnPosts.filter(p => !existingIds.has(p.id))
      allPosts.push(...newHN)
      if (newHN.length > 0) console.log(`  [HN] "${query}" → ${newHN.length} new`)
      await sleep(300)
    }

    // Deduplicate by id
    const uniquePosts = Array.from(new Map(allPosts.map(p => [p.id, p])).values())
    console.log(`  Total candidates: ${uniquePosts.length}`)

    if (uniquePosts.length === 0) continue

    // AI classify
    const classified = await classifyPosts(poll.topic, optionNames, uniquePosts)
    console.log(`  Classified relevant: ${classified.size}`)

    if (classified.size === 0) continue

    // Insert
    const rows = uniquePosts
      .filter(p => classified.has(p.id))
      .slice(0, 10) // Cap at 10 new per poll
      .map(p => ({
        poll_id: poll.id,
        platform: p.platform,
        author_name: p.author,
        author_handle: p.handle,
        content: p.text,
        stance: classified.get(p.id)!.stance,
        engagement: p.engagement,
        external_id: p.id,
        external_url: p.url,
        posted_at: p.postedAt,
      }))

    if (rows.length > 0) {
      const { error } = await sb.from('poll_voices').insert(rows)
      if (error) {
        console.error(`  Insert error: ${error.message}`)
      } else {
        totalInserted += rows.length
        console.log(`  ✅ Inserted ${rows.length} voices (${rows.filter(r => r.platform === 'reddit').length} reddit, ${rows.filter(r => r.platform === 'hackernews').length} HN)`)
      }
    }

    // Recalc stats
    const { data: allVoices } = await sb.from('poll_voices').select('stance').eq('poll_id', poll.id)
    if (allVoices?.length && opts?.length) {
      const stanceCounts: Record<string, number> = {}
      for (const v of allVoices) stanceCounts[v.stance] = (stanceCounts[v.stance] ?? 0) + 1
      const total = allVoices.length
      const s = stanceCounts['Supportive'] || 0
      const c = stanceCounts['Critical'] || 0
      const n = stanceCounts['Neutral'] || 0
      const d = stanceCounts['Divided'] || 0
      const sent = Math.round((s * 80 + n * 50 + d * 40 + c * 20) / total)

      const optScores: Record<string, number> = {}
      for (const o of opts) optScores[o.name] = 0
      if (opts.length >= 2) {
        optScores[opts[0]!.name] = s * 0.5
        optScores[opts[opts.length - 1]!.name] = c * 0.5
        if (opts.length >= 3) optScores[opts[Math.floor(opts.length / 2)]!.name] = (n + d) * 0.5
      }
      const totalScore = Object.values(optScores).reduce((a, b) => a + b, 0)
      for (const o of opts) {
        const pct = totalScore > 0 ? Math.max(5, Math.round(((optScores[o.name] ?? 0) / totalScore) * 100)) : Math.round(100 / opts.length)
        await sb.from('poll_options').update({ percentage: pct, post_count: total, sentiment_score: sent }).eq('poll_id', poll.id).eq('name', o.name)
      }
    }
  }

  console.log(`\n✅ Done. Inserted ${totalInserted} new Reddit + HN voices across ${lbPolls.length} polls.`)
}

run().catch(console.error)
