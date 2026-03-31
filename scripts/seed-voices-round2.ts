import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'
import { isMediaOrBot, isOpinionContent } from '../src/lib/pipeline/filters/account-filter'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const apiKey = process.env.API_DIRECT_KEY!

// Round 2: More emotional / opinion-focused queries for low-count polls
const LOW_POLL_QUERIES: Record<string, string[]> = {
  'lb-electricity': [
    'Lebanon no electricity 2026',
    '"power outage" Lebanon frustrated',
    'Lebanon generator mafia corrupt',
    'beirut power grid reform',
    'Lebanon dark without electricity',
    'Lebanon solar energy alternative',
  ],
  'lb-deposits': [
    'Lebanon stole my savings bank',
    '"frozen accounts" Lebanon banking',
    'Lebanon banks robbery depositors',
    'Lebanese lira savings worthless',
    'Lebanon bank restructuring plan',
    'will Lebanon banks ever pay back',
  ],
  'lb-refugees': [
    'Syrian refugees go home Lebanon',
    'Lebanon refugees burden schools hospitals',
    'deportation refugees Lebanon opinion',
    'refugees Lebanon economy impact',
    'Lebanon hosting refugees unfair',
    'Syria safe for return refugees',
  ],
  'lb-telecom': [
    'Lebanon worst internet world',
    'Lebanon mobile data expensive slow',
    '"internet in Lebanon" terrible',
    'Ogero sucks Lebanon slow internet',
    'Lebanon needs better telecom',
    'why is Lebanon internet so bad',
  ],
  'lb-corruption': [
    'Lebanon corrupt politicians jail',
    'Lebanon judiciary independent never',
    'Lebanon political class corrupt',
    'accountability Lebanon politicians',
    'Lebanon reform impossible corruption',
  ],
  'us-tiktok': [
    'TikTok should not be banned opinion',
    'government banning TikTok overreach',
    'TikTok China spy data opinion',
    'TikTok important creators livelihoods',
    'TikTok alternative if banned',
    'TikTok ban censorship opinion',
  ],
  'palestine-state': [
    '"recognize Palestine" opinion',
    'Palestine deserves statehood now',
    'Palestinian state two-state solution',
    'Palestine recognition vote opinion',
    'why Palestine not UN member',
  ],
  'inflation-2026': [
    'cost of living too high 2026',
    'groceries expensive inflation opinion',
    'rent too high inflation wages',
    'inflation affecting my family',
    '"can\'t afford" basic necessities',
    'economy better or worse 2026',
  ],
  'housing-crisis': [
    'rent too expensive afford housing',
    'housing crisis build more homes',
    'millennials can\'t buy house opinion',
    'affordable housing crisis opinion',
    'zoning laws housing shortage opinion',
    'gentrification pricing out locals',
  ],
  'ai-jobs': [
    'AI took my job laid off',
    'ChatGPT replacing workers opinion',
    'AI automation fear unemployment',
    'AI will create new jobs optimistic',
    'software engineers AI replaceable',
    'AI disruption workforce opinion',
  ],
  'saudi-vision': [
    'Saudi Arabia changing opinion',
    'NEOM Saudi progress skepticism',
    'Saudi entertainment tourism reform',
    'Saudi economy beyond oil progress',
    'MBS modernization Saudi opinion',
    'Saudi Arabia development real',
  ],
  'gulf-tech': [
    'Dubai tech startup ecosystem',
    'Abu Dhabi AI investment opinion',
    'Gulf Silicon Valley comparison',
    'UAE technology hub growing opinion',
    'Gulf tech sector talent foreigners',
    'Qatar Saudi tech investment real',
  ],
  'ukraine-peace': [
    'Ukraine war tired need peace',
    'Russia Ukraine deal possible opinion',
    'Ukraine peace impossible Putin',
    'Ukraine ceasefire opinion 2026',
    'Zelensky peace talks opinion',
  ],
  'iran-nuclear': [
    'Iran nuclear weapons dangerous opinion',
    'sanctions Iran not working opinion',
    'Iran deal diplomacy failed',
    'Iran threat Middle East opinion',
    'Iran nuclear capability scary',
  ],
  'remote-work': [
    'return to office hate RTO',
    'work from home better productivity',
    'boss forcing back to office opinion',
    'remote work culture dies',
    'hybrid work best of both worlds',
  ],
  'climate-2030': [
    'climate targets unrealistic opinion',
    'no country will meet 2030 climate',
    'climate change action too slow frustrated',
    'green energy transition feasible opinion',
  ],
  'social-media-health': [
    'Instagram ruining my kid mental health',
    'social media addicted teenagers opinion',
    'phone addiction children worried parent',
    'TikTok brain rot kids opinion',
    'ban social media children opinion',
  ],
  'education-cost': [
    'college not worth debt opinion',
    'student loan crushing debt',
    'trade school instead of college better',
    'university scam overpriced opinion',
    'degree still matters career opinion',
  ],
}

interface RawPost {
  text: string; author: string; url: string
  engagement: number; date: string; platform: 'x' | 'reddit'
}

async function searchTwitter(query: string): Promise<RawPost[]> {
  try {
    const params = new URLSearchParams({ query, sort_by: 'most_recent', page: '1' })
    const res = await fetch(`https://apidirect.io/v1/twitter/posts?${params}`, {
      headers: { 'X-API-Key': apiKey }, signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return (data.posts ?? []).map((p: any) => ({
      text: (p.snippet ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(),
      author: p.author ?? 'anonymous', url: p.url ?? '',
      engagement: (p.likes ?? 0) + (p.retweets ?? 0) + (p.replies ?? 0),
      date: p.date ?? new Date().toISOString(), platform: 'x' as const,
    })).filter((p: RawPost) => p.text.length > 40)
  } catch { return [] }
}

async function searchReddit(query: string): Promise<RawPost[]> {
  try {
    const params = new URLSearchParams({ query, sort_by: 'most_recent', page: '1' })
    const res = await fetch(`https://apidirect.io/v1/reddit/posts?${params}`, {
      headers: { 'X-API-Key': apiKey }, signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return (data.posts ?? []).map((p: any) => ({
      text: ((p.snippet ?? '') + (p.title ? ' ' + p.title : '')).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(),
      author: p.author ?? 'anonymous', url: p.url ?? '',
      engagement: (p.likes ?? 0) + (p.comments ?? 0),
      date: p.date ?? new Date().toISOString(), platform: 'reddit' as const,
    })).filter((p: RawPost) => p.text.length > 40)
  } catch { return [] }
}

function filterPosts(posts: RawPost[], existingContent: Set<string>): RawPost[] {
  const seen = new Set<string>()
  return posts.filter(p => {
    const key = p.text.slice(0, 80).toLowerCase()
    if (seen.has(key) || existingContent.has(key)) return false
    seen.add(key)
    if (isMediaOrBot(p.author, p.author)) return false
    if (!isOpinionContent(p.text)) return false
    if (p.author === 'anonymous' || p.author === 'unknown') return false
    return true
  })
}

async function classifyVoices(posts: RawPost[], pollTopic: string, options: string[]) {
  const postText = posts
    .map((p, i) => `[${i}] @${p.author} (${p.platform}): "${p.text.slice(0, 350)}"`)
    .join('\n')

  const r = await openai.chat.completions.create({
    model: 'gpt-4o-mini', temperature: 0.25,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You are classifying social media posts for the poll: "${pollTopic}"
Options: [${options.join(', ')}]

IMPORTANT: Be VERY GENEROUS. If someone talks about the same broad topic — even tangentially — include them.
Examples of what counts:
- "Electricity in Lebanon is hell" -> matches electricity reform poll
- "rent is insane these days" -> matches housing crisis poll  
- "AI is taking over everything" -> matches AI jobs poll
- "can't trust any politician" -> matches corruption poll
- "my internet is trash" -> matches telecom poll
- "prices keep going up" -> matches inflation poll

ONLY skip if the post is COMPLETELY unrelated (e.g., a cooking recipe for a politics poll).

For each match:
- stance: "Supportive", "Critical", "Neutral", or "Divided"
- sentiment: 0-100 (angry=15, frustrated=30, neutral=50, hopeful=70, excited=90)
- option: closest matching poll option

Distribute opinions across options — real discourse is divided, not unanimous.

Return JSON: {"results":[{"index":0,"stance":"Critical","sentiment":25,"option":"Option name"},...]}`
      },
      { role: 'user', content: postText },
    ],
  })

  const parsed = JSON.parse(r.choices[0]?.message?.content ?? '{}')
  return (parsed.results ?? parsed.r ?? [])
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

async function run() {
  // Get current voice counts
  const { data: allVoices } = await sb.from('poll_voices').select('poll_id,content')
  const voiceCounts: Record<string, number> = {}
  const existingContentByPoll: Record<string, Set<string>> = {}
  for (const v of allVoices ?? []) {
    voiceCounts[v.poll_id] = (voiceCounts[v.poll_id] ?? 0) + 1
    if (!existingContentByPoll[v.poll_id]) existingContentByPoll[v.poll_id] = new Set()
    existingContentByPoll[v.poll_id].add((v.content ?? '').slice(0, 80).toLowerCase())
  }

  const pollsToFill = Object.entries(LOW_POLL_QUERIES).filter(([id]) => (voiceCounts[id] ?? 0) < 15)
  console.log(`Polls needing more voices: ${pollsToFill.length}`)
  
  let grandTotal = 0

  for (const [pollId, queries] of pollsToFill) {
    const { data: poll } = await sb.from('polls').select('id,topic').eq('id', pollId).single()
    if (!poll) continue
    const { data: optionRows } = await sb.from('poll_options').select('name').eq('poll_id', pollId)
    const options = (optionRows ?? []).map(o => o.name)
    const currentCount = voiceCounts[pollId] ?? 0
    const need = 15 - currentCount

    console.log(`\n=== ${pollId} (have ${currentCount}, need ${need} more) ===`)

    const allPosts: RawPost[] = []
    for (let i = 0; i < queries.length; i += 3) {
      const batch = queries.slice(i, i + 3)
      const results = await Promise.allSettled(
        batch.flatMap(q => [searchTwitter(q), searchReddit(q)])
      )
      for (const r of results) {
        if (r.status === 'fulfilled') allPosts.push(...r.value)
      }
      await new Promise(r => setTimeout(r, 150))
    }

    console.log(`  Raw: ${allPosts.length}`)
    const existing = existingContentByPoll[pollId] ?? new Set()
    const filtered = filterPosts(allPosts, existing)
    console.log(`  Filtered: ${filtered.length}`)

    if (filtered.length < 2) continue

    const toClassify = filtered.slice(0, 50)
    const classified = await classifyVoices(toClassify, poll.topic, options)
    console.log(`  Classified: ${classified.length}`)

    const toInsert = classified.slice(0, need)
    const voices = toInsert.map((c: any) => ({
      poll_id: pollId,
      external_id: `seed2_${pollId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      platform: c.post.platform,
      author_name: c.post.author,
      author_handle: c.post.author.startsWith('@') ? c.post.author
        : (c.post.platform === 'reddit' ? `u/${c.post.author}` : `@${c.post.author}`),
      content: c.post.text.slice(0, 1000),
      stance: c.stance,
      engagement: c.post.engagement,
      external_url: c.post.url,
      posted_at: c.post.date,
    }))

    if (voices.length) {
      const { error } = await sb.from('poll_voices').insert(voices)
      if (error) console.error(`  ERROR: ${error.message}`)
      else { console.log(`  +${voices.length} voices`); grandTotal += voices.length }
    }
    await new Promise(r => setTimeout(r, 300))
  }

  console.log(`\n=== Round 2 TOTAL: +${grandTotal} voices ===`)
}

run().catch(e => console.error('FATAL:', e))
