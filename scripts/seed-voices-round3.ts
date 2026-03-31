import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'
import { isMediaOrBot, isOpinionContent } from '../src/lib/pipeline/filters/account-filter'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const apiKey = process.env.API_DIRECT_KEY!

// Round 3: Very specific emotional queries for remaining low polls
const QUERIES: Record<string, string[]> = {
  'lb-electricity': [
    '"Lebanon electricity" opinion',
    'Lebanon generator diesel expensive',
    'when will Lebanon have power',
    'EDL Lebanon useless government',
    '"no electricity" Lebanon frustrated',
    'Lebanon solar panels alternative electricity',
    'Lebanon power plant reform plan',
    'Lebanon black out daily',
  ],
  'lb-deposits': [
    '"bank deposits" Lebanon opinion',
    'Lebanon banks never give money back',
    'Lebanese savings stolen banks',
    'IMF Lebanon banks restructuring deal',
    '"my money" Lebanon banks',
    'capital control Lebanon unfair',
    'haircut deposits Lebanon',
    'Lebanon banking collapse savings',
  ],
  'lb-telecom': [
    '"Lebanon internet" opinion slow',
    'worst internet Lebanon expensive',
    'Lebanon cellular data terrible price',
    'Lebanon broadband speed pathetic',
    '"touch" OR "alfa" Lebanon expensive',
    'Lebanon mobile operator bad service',
    'Lebanon fiber optic when',
    'Ogero monopoly slow internet',
  ],
  'saudi-vision': [
    'Saudi Arabia Vision 2030 real change',
    'NEOM city realistic opinion',
    'Saudi economy diversification opinion',
    'Saudi Arabia tourism entertainment new',
    'Saudi reform social change real',
    'MBS transforming Saudi Arabia',
    'Saudi megaprojects waste money opinion',
    'Saudi Arabia post-oil economy future',
  ],
  'ai-regulation': [
    'AI regulation urgently needed',
    'government regulate AI opinion',
    'AI dangerous needs regulation',
    'regulating AI will hurt innovation',
    'AI safety regulation debate',
    'EU AI Act opinion',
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
    })).filter((p: RawPost) => p.text.length > 30)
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
    })).filter((p: RawPost) => p.text.length > 30)
  } catch { return [] }
}

async function run() {
  const { data: allVoices } = await sb.from('poll_voices').select('poll_id,content')
  const voiceCounts: Record<string, number> = {}
  const existingContent: Record<string, Set<string>> = {}
  for (const v of allVoices ?? []) {
    voiceCounts[v.poll_id] = (voiceCounts[v.poll_id] ?? 0) + 1
    if (!existingContent[v.poll_id]) existingContent[v.poll_id] = new Set()
    existingContent[v.poll_id].add((v.content ?? '').slice(0, 80).toLowerCase())
  }

  let grandTotal = 0
  for (const [pollId, queries] of Object.entries(QUERIES)) {
    const cur = voiceCounts[pollId] ?? 0
    if (cur >= 13) { console.log(`SKIP ${pollId}: already has ${cur}`); continue }
    
    const { data: poll } = await sb.from('polls').select('id,topic').eq('id', pollId).single()
    if (!poll) continue
    const { data: opts } = await sb.from('poll_options').select('name').eq('poll_id', pollId)
    const options = (opts ?? []).map(o => o.name)
    const need = 15 - cur

    console.log(`\n=== ${pollId} (have ${cur}, need ${need}) ===`)

    const allPosts: RawPost[] = []
    for (let i = 0; i < queries.length; i += 4) {
      const batch = queries.slice(i, i + 4)
      const results = await Promise.allSettled(
        batch.flatMap(q => [searchTwitter(q), searchReddit(q)])
      )
      for (const r of results) {
        if (r.status === 'fulfilled') allPosts.push(...r.value)
      }
      await new Promise(r => setTimeout(r, 150))
    }
    console.log(`  Raw: ${allPosts.length}`)

    // Filter
    const seen = new Set<string>()
    const existing = existingContent[pollId] ?? new Set()
    const filtered = allPosts.filter(p => {
      const key = p.text.slice(0, 80).toLowerCase()
      if (seen.has(key) || existing.has(key)) return false
      seen.add(key)
      if (isMediaOrBot(p.author, p.author)) return false
      if (p.author === 'anonymous' || p.author === 'unknown') return false
      // Relaxed opinion filter for round 3 — accept longer text even without opinion signals
      if (p.text.length > 100) return true
      return isOpinionContent(p.text)
    })
    console.log(`  Filtered: ${filtered.length}`)

    if (filtered.length < 2) continue

    const postText = filtered.slice(0, 50)
      .map((p, i) => `[${i}] @${p.author} (${p.platform}): "${p.text.slice(0, 350)}"`)
      .join('\n')

    const r = await openai.chat.completions.create({
      model: 'gpt-4o-mini', temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Classify social media posts for poll: "${poll.topic}" Options: [${options.join(', ')}]

Be EXTREMELY generous. Include ANY post that touches the topic even loosely.
A post about "power going out" matches an electricity poll.
A post about "can't withdraw money" matches a banking poll.
A post about "slow wifi" matches a telecom poll.
A post about "Saudi Arabia developing" matches a Vision 2030 poll.

Return JSON: {"results":[{"index":0,"stance":"Critical","sentiment":30,"option":"option name"},...]}`
        },
        { role: 'user', content: postText },
      ],
    })

    const parsed = JSON.parse(r.choices[0]?.message?.content ?? '{}')
    const items = (parsed.results ?? parsed.r ?? [])
      .map((item: any) => {
        const post = filtered[item.index]
        if (!post) return null
        return { post, stance: item.stance ?? 'Neutral', sentiment: item.sentiment ?? 50, option: item.option ?? options[0] }
      })
      .filter(Boolean)
    console.log(`  Classified: ${items.length}`)

    const toInsert = items.slice(0, need)
    const voices = toInsert.map((c: any) => ({
      poll_id: pollId,
      external_id: `seed3_${pollId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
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
      else { console.log(`  +${voices.length}`); grandTotal += voices.length }
    }
    await new Promise(r => setTimeout(r, 300))
  }
  console.log(`\n=== Round 3 TOTAL: +${grandTotal} ===`)
}

run().catch(e => console.error('FATAL:', e))
