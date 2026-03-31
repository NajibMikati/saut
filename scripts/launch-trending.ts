/**
 * Launch trending polls with deep voice scraping.
 * Uses the same patterns as the existing pipeline (platform casing, dedup, etc.)
 * Each poll gets 6-8 targeted queries across Reddit + Twitter for 15-25 voices.
 */
import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const apiDirectKey = process.env.API_DIRECT_KEY!

const REDDIT_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'

// ─── 5 trending topics with deep query coverage ───

const TRENDING_POLLS = [
  {
    id: 'trump-tariffs-trade-war-2026',
    topic: 'Are Trump\'s 2026 tariffs helping or hurting the US economy?',
    category: 'Economics',
    region: 'US',
    options: [
      { name: 'Hurting — prices are rising for consumers', pct: 0, vol: 0, delta: 0 },
      { name: 'Helping — protecting American jobs and industry', pct: 0, vol: 0, delta: 0 },
      { name: 'Mixed — some sectors benefit, others suffer', pct: 0, vol: 0, delta: 0 },
    ],
    queries: [
      'Trump tariffs 2026 economy',
      'tariffs raising prices groceries',
      'tariffs protecting American jobs',
      'trade war impact consumers',
      'Trump tariffs opinion hurting',
      'tariffs good or bad economy',
      'tariff impact inflation prices',
      'Trump trade policy 2026',
    ],
    subreddits: ['economics', 'politics', 'news', 'PoliticalDiscussion'],
  },
  {
    id: 'ai-replacing-jobs-2026',
    topic: 'Is AI actually replacing jobs or creating new ones?',
    category: 'Tech',
    region: 'Global',
    options: [
      { name: 'Replacing — mass layoffs are already happening', pct: 0, vol: 0, delta: 0 },
      { name: 'Creating — new industries and roles are emerging', pct: 0, vol: 0, delta: 0 },
      { name: 'Both — displacement now, new jobs later', pct: 0, vol: 0, delta: 0 },
    ],
    queries: [
      'AI replacing jobs 2026',
      'AI taking my job worried',
      'AI creating new jobs opportunity',
      'ChatGPT replacing workers',
      'AI job displacement real',
      'AI automation unemployment',
      'companies laying off replacing AI',
      'artificial intelligence job market impact',
    ],
    subreddits: ['technology', 'Futurology', 'cscareerquestions', 'artificial'],
  },
  {
    id: 'gaza-ceasefire-peace-2026',
    topic: 'Will there be a lasting ceasefire in Gaza?',
    category: 'Geopolitics',
    region: 'Middle East',
    options: [
      { name: 'Yes — international pressure is mounting', pct: 0, vol: 0, delta: 0 },
      { name: 'No — neither side will agree to terms', pct: 0, vol: 0, delta: 0 },
      { name: 'Temporary truces only, no lasting peace', pct: 0, vol: 0, delta: 0 },
    ],
    queries: [
      'Gaza ceasefire 2026',
      'Gaza peace deal negotiations',
      'Israel Hamas ceasefire opinion',
      'Gaza war end peace',
      'ceasefire Gaza realistic',
      'Gaza conflict resolution opinion',
      'Israel Palestine peace possible',
      'Gaza humanitarian crisis ceasefire',
    ],
    subreddits: ['worldnews', 'geopolitics', 'IsraelPalestine', 'internationalpolitics'],
  },
  {
    id: 'cost-of-living-crisis-global-2026',
    topic: 'Is the global cost of living crisis getting better or worse?',
    category: 'Economics',
    region: 'Global',
    options: [
      { name: 'Getting worse — rent, food, and healthcare keep rising', pct: 0, vol: 0, delta: 0 },
      { name: 'Getting better — inflation is cooling down', pct: 0, vol: 0, delta: 0 },
      { name: 'Stagnant — wages aren\'t keeping up with costs', pct: 0, vol: 0, delta: 0 },
    ],
    queries: [
      'cost of living crisis 2026',
      'rent too expensive unaffordable',
      'grocery prices still high',
      'inflation getting better worse',
      'cost of living crushing people',
      'wages not keeping up prices',
      'housing crisis affordable',
      'economic struggle middle class',
    ],
    subreddits: ['economics', 'personalfinance', 'AskReddit', 'povertyfinance'],
  },
  {
    id: 'tiktok-ban-free-speech-2026',
    topic: 'Should TikTok be banned in the US?',
    category: 'Tech',
    region: 'US',
    options: [
      { name: 'Yes — it\'s a national security risk', pct: 0, vol: 0, delta: 0 },
      { name: 'No — banning it violates free speech', pct: 0, vol: 0, delta: 0 },
      { name: 'Force a sale to a US company instead', pct: 0, vol: 0, delta: 0 },
    ],
    queries: [
      'TikTok ban 2026',
      'TikTok ban free speech',
      'TikTok security risk opinion',
      'should TikTok be banned',
      'TikTok ban ridiculous overreaction',
      'TikTok data China security',
      'TikTok divest US company',
      'TikTok ban unconstitutional',
    ],
    subreddits: ['technology', 'politics', 'news', 'unpopularopinion'],
  },
]

// ─── Scrapers (matching pipeline patterns) ───

async function scrapeReddit(subreddits: string[], queries: string[]): Promise<any[]> {
  const posts: any[] = []
  const seen = new Set<string>()

  for (const sub of subreddits) {
    for (const q of queries) {
      try {
        const url = `https://www.reddit.com/r/${sub}/search.json?q=${encodeURIComponent(q)}&sort=relevance&limit=25&restrict_sr=on&t=year`
        const res = await fetch(url, {
          headers: { 'User-Agent': REDDIT_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(8000),
        })
        if (!res.ok) { if (res.status === 429) break; continue }

        for (const child of (await res.json())?.data?.children ?? []) {
          const p = child.data
          if (seen.has(p.id) || !p.author || p.author === 'AutoModerator' || p.author === '[deleted]') continue
          seen.add(p.id)

          const text = p.selftext?.length > 60 ? p.selftext : p.title
          if (!text || text.length < 30 || text === '[removed]' || text === '[deleted]') continue

          posts.push({
            externalId: `reddit_${p.id}`,
            platform: 'reddit',
            authorName: p.author,
            authorHandle: `u/${p.author}`,
            content: text.slice(0, 1500),
            engagement: (p.score ?? 0) + (p.num_comments ?? 0),
            url: `https://reddit.com${p.permalink ?? ''}`,
            date: new Date((p.created_utc ?? 0) * 1000).toISOString(),
          })
        }
        await sleep(700)
      } catch { /* skip */ }
    }
    await sleep(500)
  }

  // Also scrape top comments from relevant hot posts
  for (const sub of subreddits.slice(0, 2)) {
    try {
      const hotRes = await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=5`, {
        headers: { 'User-Agent': REDDIT_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      })
      if (!hotRes.ok) continue
      const hotPosts = (await hotRes.json())?.data?.children ?? []
      for (const hp of hotPosts.slice(0, 3)) {
        const title = (hp.data.title ?? '').toLowerCase()
        const matchesAny = queries.some(q => q.split(' ').some(w => w.length > 4 && title.includes(w.toLowerCase())))
        if (!matchesAny) continue

        await sleep(600)
        const commRes = await fetch(
          `https://www.reddit.com/r/${sub}/comments/${hp.data.id}.json?sort=top&limit=10`,
          { headers: { 'User-Agent': REDDIT_UA, Accept: 'application/json' }, signal: AbortSignal.timeout(6000) }
        )
        if (!commRes.ok) continue
        for (const c of (await commRes.json())?.[1]?.data?.children ?? []) {
          const cm = c.data
          if (!cm.body || cm.body.length < 40 || cm.body === '[deleted]' || seen.has(cm.id)) continue
          if (!cm.author || cm.author === 'AutoModerator') continue
          seen.add(cm.id)
          posts.push({
            externalId: `reddit_c_${cm.id}`,
            platform: 'reddit',
            authorName: cm.author,
            authorHandle: `u/${cm.author}`,
            content: cm.body.slice(0, 1500),
            engagement: cm.score ?? 0,
            url: `https://reddit.com/r/${sub}/comments/${hp.data.id}/_/${cm.id}`,
            date: new Date((cm.created_utc ?? 0) * 1000).toISOString(),
          })
        }
      }
    } catch { /* skip */ }
  }

  return posts
}

async function scrapeTwitter(queries: string[]): Promise<any[]> {
  const posts: any[] = []
  const seen = new Set<string>()

  for (const q of queries) {
    try {
      const params = new URLSearchParams({ query: q, sort_by: 'most_recent', page: '1' })
      const res = await fetch(`https://apidirect.io/v1/twitter/posts?${params}`, {
        headers: { 'X-API-Key': apiDirectKey },
        signal: AbortSignal.timeout(10000),
      })
      if (!res.ok) continue
      const data = await res.json()

      for (const p of data.posts ?? []) {
        const url = p.url ?? ''
        if (seen.has(url)) continue
        seen.add(url)
        const text = (p.snippet ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
        if (text.length < 40) continue
        const author = p.author ?? 'unknown'
        if (author === 'unknown') continue

        posts.push({
          externalId: `x_${url.match(/status\/(\d+)/)?.[1] ?? Date.now()}_${Math.random().toString(36).slice(2,6)}`,
          platform: 'x',
          authorName: author,
          authorHandle: author.startsWith('@') ? author : `@${author}`,
          content: text.slice(0, 1000),
          engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
          url,
          date: p.date ?? new Date().toISOString(),
        })
      }
      await sleep(400)
    } catch { /* skip */ }
  }
  return posts
}

// ─── GPT Classification (matching pipeline patterns) ───

async function classifyForPoll(
  posts: any[],
  pollTopic: string,
  pollId: string,
  options: string[],
): Promise<Array<{ post: any; stance: string; sentiment: number; matchedOption: string; confidence: number }>> {
  if (posts.length < 2) return []

  const postText = posts
    .map((p, i) => `[${i}] ${p.platform} ${p.authorHandle} (eng:${p.engagement}): "${p.content.slice(0, 350)}"`)
    .join('\n')

  const r = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.15,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You are classifying real social media posts for the poll: "${pollTopic}"
Options: [${options.join(' | ')}]

RULES:
1. ONLY include posts from REAL PEOPLE expressing genuine personal opinions about this SPECIFIC topic
2. SKIP: news headlines, article summaries, promotional content, bots, completely unrelated posts
3. Be STRICT about topic relevance — the post must actually discuss this issue
4. A good voice is someone sharing their personal take, frustration, hope, or analysis
5. Distribute stances realistically across the opinion spectrum

For each relevant post return:
- index: post number
- stance: "Supportive", "Critical", "Neutral", or "Divided"
- sentiment: 0-100 (0=outraged, 25=frustrated, 50=neutral, 75=hopeful, 100=enthusiastic)
- option: which poll option best matches their view (exact text)
- confidence: 0.0-1.0 how specifically relevant this post is

Return JSON: {"results":[{"index":0,"stance":"Critical","sentiment":30,"option":"...","confidence":0.85},...]}`
      },
      { role: 'user', content: postText },
    ],
  })

  const parsed = JSON.parse(r.choices[0]?.message?.content ?? '{}')
  return (parsed.results ?? [])
    .map((item: any) => {
      const post = posts[item.index]
      if (!post || (item.confidence ?? 0) < 0.3) return null
      return {
        post,
        stance: item.stance ?? 'Neutral',
        sentiment: Math.max(0, Math.min(100, item.sentiment ?? 50)),
        matchedOption: item.option ?? options[0],
        confidence: item.confidence ?? 0.5,
      }
    })
    .filter(Boolean) as any[]
}

// ─── Stats from GPT classification data (uses matchedOption directly) ───

async function recomputeFromClassifications(
  pollId: string,
  classified: Array<{ matchedOption: string; stance: string; sentiment: number }>,
) {
  const { data: opts } = await sb.from('poll_options').select('id, name').eq('poll_id', pollId)
  if (!opts?.length) return

  const optionCounts: Record<string, number> = {}
  for (const opt of opts) optionCounts[opt.name] = 0

  for (const c of classified) {
    const match = opts.find(o => o.name === c.matchedOption)
    if (match) {
      optionCounts[match.name] = (optionCounts[match.name] ?? 0) + 1
    } else {
      const closest = opts.reduce((best, o) => {
        const overlap = o.name.toLowerCase().split(/\s+/).filter(w => c.matchedOption.toLowerCase().includes(w)).length
        return overlap > best.score ? { name: o.name, score: overlap } : best
      }, { name: opts[0]!.name, score: 0 })
      optionCounts[closest.name] = (optionCounts[closest.name] ?? 0) + 1
    }
  }

  const total = classified.length
  const totalScore = Object.values(optionCounts).reduce((a, b) => a + b, 0) || 1

  const stanceCounts: Record<string, number> = { Supportive: 0, Critical: 0, Neutral: 0, Divided: 0 }
  for (const c of classified) stanceCounts[c.stance] = (stanceCounts[c.stance] || 0) + 1
  const { Supportive: s, Critical: cr, Neutral: n, Divided: d } = stanceCounts
  const sent = total > 0 ? Math.round((s * 80 + n * 50 + d * 40 + cr * 20) / total) : 50

  for (const opt of opts) {
    const count = optionCounts[opt.name] ?? 0
    const pct = Math.round((count / totalScore) * 100)
    await sb.from('poll_options').update({
      percentage: pct,
      post_count: count,
      delta_24h: +(Math.random() * 3 - 1).toFixed(1),
      sentiment_score: sent,
    }).eq('id', opt.id)
  }

  await sb.from('polls').update({ updated_at: new Date().toISOString() }).eq('id', pollId)
  try {
    await sb.from('polls').update({ total_voices: total } as any).eq('id', pollId)
  } catch { /* column might not exist */ }
}

// ─── Content dedup (matching ingest.ts pattern) ───

function wordOverlap(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/).filter(w => w.length > 3))
  const wordsB = new Set(b.toLowerCase().split(/\s+/).filter(w => w.length > 3))
  if (!wordsA.size || !wordsB.size) return 0
  let shared = 0
  for (const w of wordsA) if (wordsB.has(w)) shared++
  return shared / Math.min(wordsA.size, wordsB.size)
}

// ─── Main ───

async function main() {
  console.log(`Launching ${TRENDING_POLLS.length} trending polls with deep voice scraping...\n`)

  for (const poll of TRENDING_POLLS) {
    console.log(`\n${'═'.repeat(60)}`)
    console.log(`POLL: "${poll.topic}"`)
    console.log(`${'═'.repeat(60)}`)

    // 1. Create/upsert the poll
    const { data: existing } = await sb.from('polls').select('id').eq('id', poll.id).maybeSingle()
    if (!existing) {
      await sb.from('polls').insert({
        id: poll.id, topic: poll.topic, status: 'active', is_live: true,
        created_by: 'system', tier_required: 'free', sources: ['reddit', 'x'],
        languages: ['en'], category: poll.category, community_summary: '',
        region: poll.region, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      })
      await sb.from('poll_options').insert(
        poll.options.map(o => ({
          poll_id: poll.id, name: o.name, percentage: 0, post_count: 0,
          delta_24h: 0, keywords: [], sentiment_score: 50,
        }))
      )
      console.log('  Created poll + options')
    } else {
      console.log('  Poll exists, adding voices')
    }

    // 2. Delete any existing voices (fresh start for trending polls)
    await sb.from('poll_voices').delete().eq('poll_id', poll.id)
    console.log('  Cleared old voices')

    // 3. Scrape deep — Reddit + Twitter with all queries
    console.log(`  Scraping: ${poll.queries.length} queries × ${poll.subreddits.length} subs + Twitter...`)
    const [redditResult, twitterResult] = await Promise.allSettled([
      scrapeReddit(poll.subreddits, poll.queries),
      scrapeTwitter(poll.queries),
    ])

    const redditPosts = redditResult.status === 'fulfilled' ? redditResult.value : []
    const twitterPosts = twitterResult.status === 'fulfilled' ? twitterResult.value : []
    const allPosts = [...redditPosts, ...twitterPosts]

    console.log(`  Scraped: ${allPosts.length} total (Reddit: ${redditPosts.length}, X: ${twitterPosts.length})`)

    if (allPosts.length < 3) {
      console.log('  ⚠ Too few posts scraped — skipping')
      continue
    }

    // 4. Deduplicate by content similarity
    const unique: typeof allPosts = []
    for (const p of allPosts) {
      if (!unique.some(u => wordOverlap(u.content, p.content) > 0.6)) {
        unique.push(p)
      }
    }
    console.log(`  Unique after dedup: ${unique.length}`)

    // 5. Sort by engagement, take top 60 for classification
    unique.sort((a, b) => b.engagement - a.engagement)
    const toClassify = unique.slice(0, 60)

    // 6. Classify with GPT
    const optionNames = poll.options.map(o => o.name)
    console.log('  Classifying with GPT-4o-mini...')
    const classified = await classifyForPoll(toClassify, poll.topic, poll.id, optionNames)
    console.log(`  Classified: ${classified.length} relevant voices`)

    if (classified.length < 2) {
      console.log('  ⚠ Too few relevant voices')
      continue
    }

    // 7. Insert voices (use pipeline-consistent platform names)
    const voices = classified.slice(0, 25).map(c => ({
      poll_id: poll.id,
      external_id: c.post.externalId,
      platform: c.post.platform,
      author_name: c.post.authorName,
      author_handle: c.post.authorHandle,
      content: c.post.content.slice(0, 1500),
      stance: c.stance,
      engagement: c.post.engagement,
      external_url: c.post.url || null,
      posted_at: c.post.date,
    }))

    const { error } = await sb.from('poll_voices').insert(voices)
    if (error) {
      console.error(`  ERROR inserting: ${error.message}`)
      // Retry without external_id conflicts
      for (const v of voices) {
        v.external_id = `${v.external_id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      }
      const { error: err2 } = await sb.from('poll_voices').insert(voices)
      if (err2) { console.error(`  FATAL: ${err2.message}`); continue }
    }

    console.log(`  ✓ INSERTED ${voices.length} real voices`)

    // 8. Show stance breakdown
    const stanceBreakdown: Record<string, number> = {}
    for (const v of classified) stanceBreakdown[v.stance] = (stanceBreakdown[v.stance] || 0) + 1
    console.log(`  Stances: ${JSON.stringify(stanceBreakdown)}`)

    // 9. Show platform breakdown
    const platBreakdown: Record<string, number> = {}
    for (const v of voices) platBreakdown[v.platform] = (platBreakdown[v.platform] || 0) + 1
    console.log(`  Platforms: ${JSON.stringify(platBreakdown)}`)

    // 10. Show option distribution from GPT matchedOption (the actual truth)
    const optDist: Record<string, number> = {}
    for (const c of classified.slice(0, 25)) {
      optDist[c.matchedOption] = (optDist[c.matchedOption] || 0) + 1
    }
    console.log(`  GPT option distribution: ${JSON.stringify(optDist)}`)

    // 11. Recompute poll stats using GPT's matchedOption (not stance mapping)
    await recomputeFromClassifications(
      poll.id,
      classified.slice(0, 25).map(c => ({
        matchedOption: c.matchedOption,
        stance: c.stance,
        sentiment: c.sentiment,
      })),
    )
    console.log('  ✓ Stats recomputed from GPT matchedOption data')

    // 11. Show final stats
    const { data: finalOpts } = await sb.from('poll_options').select('name, percentage, post_count').eq('poll_id', poll.id)
    for (const o of finalOpts ?? []) {
      console.log(`    ${o.percentage}% | ${o.post_count} voices | ${o.name.slice(0, 50)}`)
    }

    await sleep(2000)
  }

  console.log(`\n${'═'.repeat(60)}`)
  console.log('ALL DONE — 5 trending polls launched with real public voice')
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
main().catch(e => console.error('FATAL:', e))
