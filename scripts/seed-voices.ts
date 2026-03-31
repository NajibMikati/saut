import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'
import { isMediaOrBot, isOpinionContent } from '../src/lib/pipeline/filters/account-filter'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const apiKey = process.env.API_DIRECT_KEY!

// Each poll gets multiple targeted search queries
const POLL_QUERIES: Record<string, string[]> = {
  'lb-electricity': [
    'Lebanon electricity 24 hours',
    'Lebanon power cuts generator',
    'EDL Lebanon reform',
    'beirut electricity crisis',
  ],
  'lb-deposits': [
    'Lebanon bank deposits stolen',
    'Lebanese banks frozen money',
    'Lebanon banking crisis savings',
    'lira depositors Lebanon',
  ],
  'lb-refugees': [
    'Syrian refugees Lebanon return',
    'Lebanon refugees crisis burden',
    'Syrian displacement Lebanon',
  ],
  'lb-telecom': [
    'Lebanon internet speed terrible',
    'Ogero Lebanon telecom privatize',
    'Lebanon 5G mobile service',
  ],
  'lb-corruption': [
    'Lebanon corruption investigation',
    'Lebanese politicians accountability',
    'Lebanon anti-corruption reform',
  ],
  'us-tariffs': [
    'Trump tariffs 2026 opinion',
    'tariffs raising prices groceries',
    'trade war tariffs hurting',
    'tariffs protecting American jobs',
  ],
  'us-tiktok': [
    'TikTok ban free speech',
    'TikTok security risk opinion',
    'should TikTok be banned',
    'TikTok ban ridiculous',
  ],
  'ukraine-peace': [
    'Ukraine Russia peace deal opinion',
    'Ukraine peace negotiations will fail',
    'Ukraine ceasefire realistic',
    'Ukraine war peace talks',
  ],
  'iran-nuclear': [
    'Iran nuclear program sanctions opinion',
    'Iran nuclear threat dangerous',
    'Iran diplomacy nuclear deal',
  ],
  'palestine-state': [
    'Palestine statehood recognition opinion',
    'Palestine UN member state deserve',
    'Palestinian state recognition long overdue',
    'Palestine independence opinion',
  ],
  'ai-jobs': [
    'AI taking my job worried',
    'AI replacing workers opinion',
    'AI creating new jobs opportunity',
    'automation unemployment fear',
    'AI job displacement real',
  ],
  'ai-regulation': [
    'AI regulation needed dangerous',
    'regulate AI before too late',
    'AI regulation stifle innovation',
    'government regulate artificial intelligence',
  ],
  'social-media-health': [
    'social media kids mental health',
    'Instagram depression teenagers',
    'social media addiction youth',
    'screen time children anxiety',
  ],
  'inflation-2026': [
    'inflation over or still bad',
    'cost of living still high',
    'grocery prices inflation opinion',
    'inflation getting better worse',
  ],
  'housing-crisis': [
    'housing crisis solution opinion',
    'rent too expensive unaffordable',
    'build more housing fix crisis',
    'housing market broken',
  ],
  'climate-2030': [
    'climate targets 2030 unrealistic',
    'will we meet climate goals',
    'climate change action too slow',
  ],
  'remote-work': [
    'remote work better than office',
    'return to office hate opinion',
    'work from home permanent',
    'hybrid work future opinion',
  ],
  'education-cost': [
    'college degree not worth it',
    'university expensive waste money',
    'degree still worth the debt',
    'trade school better than college',
  ],
  'saudi-vision': [
    'Saudi Vision 2030 opinion real progress',
    'Saudi Arabia economy transform opinion',
    'MBS Vision 2030 working or not',
  ],
  'gulf-tech': [
    'Dubai tech hub opinion',
    'Gulf states technology investment',
    'UAE tech sector growing opinion',
    'Middle East technology future',
  ],
}

interface RawPost {
  text: string
  author: string
  url: string
  engagement: number
  date: string
  platform: 'x' | 'reddit'
}

async function searchTwitter(query: string): Promise<RawPost[]> {
  try {
    const params = new URLSearchParams({ query, sort_by: 'most_recent', page: '1' })
    const res = await fetch(`https://apidirect.io/v1/twitter/posts?${params}`, {
      headers: { 'X-API-Key': apiKey },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return (data.posts ?? []).map((p: any) => ({
      text: (p.snippet ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(),
      author: p.author ?? 'anonymous',
      url: p.url ?? '',
      engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
      date: p.date ?? new Date().toISOString(),
      platform: 'x' as const,
    })).filter((p: RawPost) => p.text.length > 40)
  } catch { return [] }
}

async function searchReddit(query: string): Promise<RawPost[]> {
  try {
    const params = new URLSearchParams({ query, sort_by: 'most_recent', page: '1' })
    const res = await fetch(`https://apidirect.io/v1/reddit/posts?${params}`, {
      headers: { 'X-API-Key': apiKey },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return (data.posts ?? []).map((p: any) => ({
      text: ((p.snippet ?? '') + (p.title ? ' ' + p.title : '')).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(),
      author: p.author ?? 'anonymous',
      url: p.url ?? '',
      engagement: (p.likes ?? 0) + (p.comments ?? 0),
      date: p.date ?? new Date().toISOString(),
      platform: 'reddit' as const,
    })).filter((p: RawPost) => p.text.length > 40)
  } catch { return [] }
}

function filterPosts(posts: RawPost[]): RawPost[] {
  const seen = new Set<string>()
  return posts.filter(p => {
    // Dedup by content similarity (first 80 chars)
    const key = p.text.slice(0, 80).toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    // Bot/media filter
    if (isMediaOrBot(p.author, p.author)) return false
    // Opinion filter
    if (!isOpinionContent(p.text)) return false
    // Skip anonymous
    if (p.author === 'anonymous' || p.author === 'unknown') return false
    return true
  })
}

async function classifyVoices(
  posts: RawPost[],
  pollTopic: string,
  options: string[],
): Promise<Array<{ post: RawPost; stance: string; sentiment: number; matchedOption: string }>> {
  const postText = posts
    .map((p, i) => `[${i}] @${p.author} (${p.platform}): "${p.text.slice(0, 350)}"`)
    .join('\n')

  const r = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Classify these social media posts for the poll: "${pollTopic}"
Options: [${options.join(', ')}]

For EACH post that expresses a clear opinion related to this topic, return:
- index: post number
- stance: "Supportive", "Critical", "Neutral", or "Divided" 
- sentiment: 0-100 (0=rage, 25=frustrated, 50=neutral, 75=optimistic, 100=enthusiastic)
- option: which poll option best matches their view

IMPORTANT: 
- ONLY include posts from REAL PEOPLE expressing personal opinions
- SKIP any posts that are: news reports, AI bot responses, promotional content, or completely unrelated
- Be GENEROUS matching — if someone complains about the topic, that's relevant
- Distribute across options realistically — not everything should be one option

Return JSON: {"results":[{"index":0,"stance":"Critical","sentiment":25,"option":"Option name"},...]}`
      },
      { role: 'user', content: postText },
    ],
  })

  const parsed = JSON.parse(r.choices[0]?.message?.content ?? '{}')
  const items = parsed.results ?? parsed.r ?? []

  return items
    .map((item: any) => {
      const post = posts[item.index]
      if (!post) return null
      return {
        post,
        stance: item.stance ?? 'Neutral',
        sentiment: Math.max(0, Math.min(100, item.sentiment ?? 50)),
        matchedOption: item.option ?? options[0] ?? '',
      }
    })
    .filter(Boolean)
}

async function processPolls() {
  const pollIds = Object.keys(POLL_QUERIES)
  let grandTotal = 0

  for (const pollId of pollIds) {
    const { data: poll } = await sb.from('polls').select('id,topic').eq('id', pollId).single()
    if (!poll) { console.log(`SKIP ${pollId}: not found`); continue }
    const { data: optionRows } = await sb.from('poll_options').select('name').eq('poll_id', pollId)
    const options = (optionRows ?? []).map(o => o.name)
    const queries = POLL_QUERIES[pollId]!

    console.log(`\n=== ${pollId}: "${poll.topic}" ===`)
    console.log(`  Queries: ${queries.length}, Options: [${options.join(', ')}]`)

    // Scrape from multiple queries in parallel
    const allPosts: RawPost[] = []
    const queryBatches = []
    for (let i = 0; i < queries.length; i += 2) {
      queryBatches.push(queries.slice(i, i + 2))
    }

    for (const batch of queryBatches) {
      const results = await Promise.allSettled(
        batch.flatMap(q => [searchTwitter(q), searchReddit(q)])
      )
      for (const r of results) {
        if (r.status === 'fulfilled') allPosts.push(...r.value)
      }
      await new Promise(r => setTimeout(r, 200))
    }

    console.log(`  Raw: ${allPosts.length} posts`)

    // Filter
    const filtered = filterPosts(allPosts)
    console.log(`  Filtered: ${filtered.length} (removed ${allPosts.length - filtered.length} bots/dupes)`)

    if (filtered.length < 3) {
      console.log(`  WARN: Too few posts for ${pollId}`)
      continue
    }

    // Take up to 40 for classification (enough to get 15-25 good ones)
    const toClassify = filtered.slice(0, 40)

    // Classify
    const classified = await classifyVoices(toClassify, poll.topic, options)
    console.log(`  Classified: ${classified.length}`)

    // Insert (take up to 25)
    const toInsert = classified.slice(0, 25)
    const voices = toInsert.map(c => ({
      poll_id: pollId,
      external_id: `seed_${pollId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      platform: c.post.platform,
      author_name: c.post.author,
      author_handle: c.post.author.startsWith('@') ? c.post.author : (c.post.platform === 'reddit' ? `u/${c.post.author}` : `@${c.post.author}`),
      content: c.post.text.slice(0, 1000),
      stance: c.stance,
      engagement: c.post.engagement,
      external_url: c.post.url,
      posted_at: c.post.date,
    }))

    if (voices.length) {
      const { error } = await sb.from('poll_voices').insert(voices)
      if (error) {
        console.error(`  ERROR: ${error.message}`)
      } else {
        console.log(`  INSERTED: ${voices.length} voices`)
        grandTotal += voices.length
      }
    }

    await new Promise(r => setTimeout(r, 300))
  }

  console.log(`\n=== TOTAL: ${grandTotal} voices across ${pollIds.length} polls ===`)
}

processPolls().catch(e => console.error('FATAL:', e))
