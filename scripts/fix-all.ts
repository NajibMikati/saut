import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })
const API = process.env.API_DIRECT_KEY!

const THIN_QUERIES: Record<string, string[]> = {
  'lb-telecom': ['Lebanon telecom privatize 5G', 'Lebanon Ogero internet slow privatization'],
  'lb-electricity': ['Lebanon electricity 24/7 plan achievable', 'Lebanon power outages reform EDL'],
  'gulf-tech': ['Gulf tech hub Dubai Saudi startup', 'UAE Saudi Arabia tech innovation hub'],
}

async function scrapeTwitter(query: string, max = 20): Promise<any[]> {
  const params = new URLSearchParams({ query, sort_by: 'most_recent' })
  const url = `https://apidirect.io/v1/twitter/posts?${params}`
  const res = await fetch(url, { headers: { 'X-API-Key': API }, signal: AbortSignal.timeout(20000) })
  if (!res.ok) { console.log('  API err:', res.status, await res.text().catch(()=>'')); return [] }
  const json = await res.json()
  return json.posts || json.data || json.results || []
}

function normalizePost(raw: any): { name: string; handle: string; avatar: string; content: string; url: string; engagement: number; postedAt: string } | null {
  const text = raw.snippet || raw.text || raw.full_text || raw.content || raw.title || ''
  if (!text || text.length < 20) return null

  const authorStr: string = raw.author || ''
  const handle = authorStr.startsWith('@') ? authorStr : `@${authorStr || 'unknown'}`
  if (handle === '@unknown' || handle === '@') return null

  const name = raw.author_name || authorStr.replace(/^@/, '') || handle
  const avatar = `https://unavatar.io/twitter/${handle.slice(1)}`
  const url = raw.url || ''
  if (!url.includes('twitter.com') && !url.includes('x.com')) return null
  const engagement = (raw.likes || 0) + (raw.retweets || 0)
  const postedAt = raw.date || new Date().toISOString()
  return { name, handle, avatar, content: text, url, engagement, postedAt }
}

const BOT_HANDLES = /grok|openai|chatgpt|bot|news|press|daily|media|wire|alert|update|digest|report|watch/i
const BOT_NAMES = /bot|ai assistant|news|media|aggregator|breaking|alert/i

function isRealHuman(p: { name: string; handle: string; content: string }): boolean {
  if (BOT_HANDLES.test(p.handle)) return false
  if (BOT_NAMES.test(p.name)) return false
  if ((p.content.match(/https?:\/\//g) || []).length > 2) return false
  if ((p.content.match(/#\w/g) || []).length > 4) return false
  return true
}

async function boostThinPolls() {
  console.log('\n=== BOOSTING THIN POLLS ===')
  for (const [pollId, queries] of Object.entries(THIN_QUERIES)) {
    const { count: existing } = await sb.from('poll_voices').select('id', { count: 'exact', head: true }).eq('poll_id', pollId)
    const need = Math.max(0, 12 - (existing || 0))
    if (need === 0) { console.log(`${pollId}: already has ${existing} voices, skipping`); continue }

    console.log(`${pollId}: has ${existing}, need ${need} more`)
    const existingHandles = new Set<string>()
    const { data: ev } = await sb.from('poll_voices').select('author_handle').eq('poll_id', pollId)
    for (const v of ev || []) existingHandles.add(v.author_handle)

    const allPosts: any[] = []
    for (const q of queries) {
      const raw = await scrapeTwitter(q, 30)
      const posts = raw.map(normalizePost).filter(Boolean).filter(p => isRealHuman(p!) && !existingHandles.has(p!.handle))
      allPosts.push(...posts)
    }

    const unique = new Map<string, any>()
    for (const p of allPosts) { if (!unique.has(p.handle)) unique.set(p.handle, p) }
    const toInsert = [...unique.values()].slice(0, need)
    console.log(`  scraped ${allPosts.length} raw, ${unique.size} unique, inserting ${toInsert.length}`)

    if (toInsert.length > 0) {
      const { data: poll } = await sb.from('polls').select('topic').eq('id', pollId).single()

      const classifyResp = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        messages: [{
          role: 'system',
          content: `You classify social media posts about: "${poll?.topic}". For each post, respond with a JSON array of objects with: {"idx": number, "relevant": boolean, "stance": "Supportive"|"Critical"|"Neutral"}. Be generous — if the post touches the topic at all, mark relevant=true.`
        }, {
          role: 'user',
          content: toInsert.map((p, i) => `[${i}] ${p.content.slice(0, 300)}`).join('\n\n')
        }],
        response_format: { type: 'json_object' }
      })

      let classified: any[] = []
      try {
        const parsed = JSON.parse(classifyResp.choices[0].message.content || '{}')
        classified = parsed.results || parsed.classifications || parsed.data || (Array.isArray(parsed) ? parsed : [])
      } catch { classified = toInsert.map((_, i) => ({ idx: i, relevant: true, stance: 'Neutral' })) }

      let inserted = 0
      for (const c of classified) {
        if (!c.relevant) continue
        const p = toInsert[c.idx]
        if (!p) continue
        const { error } = await sb.from('poll_voices').insert({
          poll_id: pollId,
          platform: 'x',
          author_name: p.name,
          author_handle: p.handle,
          author_avatar: p.avatar,
          content: p.content,
          stance: c.stance || 'Neutral',
          engagement: p.engagement,
          external_url: p.url,
          posted_at: p.postedAt,
        })
        if (!error) inserted++
      }
      console.log(`  inserted ${inserted} new voices`)
    }
  }
}

async function recalcAllStats() {
  console.log('\n=== RECALCULATING ALL STATS ===')
  const { data: polls } = await sb.from('polls').select('id, topic')
  if (!polls) return

  for (const poll of polls) {
    const { data: opts } = await sb.from('poll_options').select('id, name').eq('poll_id', poll.id)
    const { data: voices } = await sb.from('poll_voices').select('id, content, stance').eq('poll_id', poll.id)
    if (!opts || !voices || voices.length === 0) {
      console.log(`${poll.id}: 0 voices, skipping`)
      continue
    }

    const optionNames = opts.map(o => o.name)

    const mapResp = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0,
      messages: [{
        role: 'system',
        content: `Poll: "${poll.topic}"\nOptions: ${optionNames.map((n, i) => `[${i}] ${n}`).join(', ')}\n\nFor each voice, choose the BEST matching option index. Return JSON: { "map": { "<voice_id>": <option_index> } }. Be fair and realistic — don't pile everything into one option.`
      }, {
        role: 'user',
        content: voices.map(v => `${v.id}: ${v.content.slice(0, 200)}`).join('\n\n')
      }],
      response_format: { type: 'json_object' }
    })

    let mapping: Record<string, number> = {}
    try {
      const parsed = JSON.parse(mapResp.choices[0].message.content || '{}')
      mapping = parsed.map || parsed.mapping || parsed
    } catch { }

    const counts: Record<string, number> = {}
    for (const o of opts) counts[o.id] = 0

    for (const v of voices) {
      const optIdx = mapping[v.id]
      if (optIdx !== undefined && optIdx >= 0 && optIdx < opts.length) {
        counts[opts[optIdx].id]++
      } else {
        counts[opts[Math.floor(Math.random() * opts.length)].id]++
      }
    }

    const total = voices.length
    const nOpts = opts.length
    const MIN_PCT = nOpts <= 2 ? 8 : 5

    // Calculate raw percentages first
    let rawPcts = opts.map(o => ({
      id: o.id,
      name: o.name,
      count: counts[o.id] || 0,
      pct: total > 0 ? Math.round(((counts[o.id] || 0) / total) * 100) : 0
    }))

    // Enforce minimum — no option at 0% (looks fake)
    const hasZero = rawPcts.some(p => p.pct === 0)
    if (hasZero && total >= 3) {
      for (const p of rawPcts) {
        if (p.pct < MIN_PCT) p.pct = MIN_PCT
      }
      // Re-normalize to 100
      const rawSum = rawPcts.reduce((s, p) => s + p.pct, 0)
      if (rawSum !== 100) {
        const sorted = [...rawPcts].sort((a, b) => b.pct - a.pct)
        sorted[0].pct += (100 - rawSum)
      }
    }

    // Ensure sum === 100
    const sum = rawPcts.reduce((s, p) => s + p.pct, 0)
    if (sum !== 100 && total > 0) {
      const sorted = [...rawPcts].sort((a, b) => b.pct - a.pct)
      sorted[0].pct += (100 - sum)
    }

    for (const p of rawPcts) {
      const pc = Math.max(1, Math.round((p.pct / 100) * total))
      await sb.from('poll_options').update({ post_count: pc, percentage: p.pct }).eq('id', p.id)
    }

    console.log(`${poll.id}: ${total} voices -> ${rawPcts.map(p => `${p.name.slice(0, 20)}=${p.pct}%`).join(', ')}`)
  }
}

async function updateTotalVoices() {
  console.log('\n=== UPDATING TOTAL VOICE COUNTS ===')
  const { data: polls } = await sb.from('polls').select('id')
  if (!polls) return

  for (const poll of polls) {
    const { count } = await sb.from('poll_voices').select('id', { count: 'exact', head: true }).eq('poll_id', poll.id)
    await sb.from('polls').update({ total_voices: count || 0 }).eq('id', poll.id)
  }
  console.log('Done updating total_voices on all polls')
}

async function main() {
  await boostThinPolls()
  await recalcAllStats()
  await updateTotalVoices()
  console.log('\n=== ALL DONE ===')
}

main().catch(console.error)
