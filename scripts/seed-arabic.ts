import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })
const API_KEY = process.env.API_DIRECT_KEY!

const ARABIC_QUERIES: Record<string, string[]> = {
  'lb-deposits': ['الودائع المصرفية لبنان', 'البنوك اللبنانية اموال المودعين'],
  'lb-imf-reform': ['لبنان صندوق النقد الدولي اصلاح', 'لبنان IMF شروط'],
  'lb-lira-dollarization': ['الليرة اللبنانية الدولار', 'لبنان دولرة اقتصاد'],
  'lb-central-bank': ['مصرف لبنان المركزي اصلاح', 'حاكم مصرف لبنان'],
  'lb-electricity': ['كهرباء لبنان تغذية', 'لبنان كهرباء ٢٤ ساعة اصلاح'],
  'lb-internet': ['انترنت لبنان اوجيرو', 'لبنان اتصالات خصخصة'],
  'lb-port-rebuild': ['مرفأ بيروت اعادة اعمار', 'بيروت مرفأ انفجار بناء'],
  'lb-water-crisis': ['ازمة مياه لبنان', 'لبنان مياه بنية تحتية'],
  'lb-corruption': ['لبنان فساد محاسبة تحقيق', 'فساد لبنان محاكمة'],
  'lb-judiciary': ['القضاء اللبناني استقلالية', 'لبنان قضاء احزاب اصلاح'],
  'lb-elections': ['انتخابات لبنان تغيير', 'لبنان انتخابات نيابية'],
  'lb-decentralization': ['لبنان لامركزية بلديات', 'لبنان حوكمة مركزية بيروت'],
  'lb-refugees': ['لبنان لاجئين سوريين عودة', 'لبنان سوريين نازحين'],
  'lb-brain-drain': ['لبنان هجرة شباب', 'هجرة الادمغة لبنان اقتصاد'],
  'lb-healthcare': ['لبنان مستشفيات صحة ازمة', 'لبنان اطباء هجرة صحة'],
  'lb-education': ['لبنان تعليم مدارس ازمة', 'لبنان تعليم رسمي معلمين'],
  'lb-hezbollah-future': ['حزب الله لبنان مستقبل', 'حزب الله سلاح لبنان'],
  'lb-israel-ceasefire': ['لبنان اسرائيل وقف نار', 'لبنان جنوب اسرائيل سلام'],
  'lb-sovereignty': ['لبنان سيادة ايران تدخل', 'لبنان استقلال سيادة'],
  'lb-diaspora-role': ['الاغتراب اللبناني تصويت', 'لبنان مغتربين حقوق انتخاب'],
}

const BOT = /grok|openai|chatgpt|bot|news|press|daily|media|wire|alert|update|digest|aggregat|breaking/i

async function scrape(query: string): Promise<any[]> {
  const params = new URLSearchParams({ query, sort_by: 'most_recent' })
  try {
    const res = await fetch(`https://apidirect.io/v1/twitter/posts?${params}`, {
      headers: { 'X-API-Key': API_KEY },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return []
    return (await res.json()).posts || []
  } catch { return [] }
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').trim()
}

function normalize(raw: any): any | null {
  const text = stripHtml(raw.snippet || raw.title || '')
  if (!text || text.length < 20) return null
  const author = raw.author || ''
  if (!author) return null
  const handle = author.startsWith('@') ? author : `@${author}`
  if (BOT.test(handle)) return null
  const url = raw.url || ''
  if (!url.includes('twitter.com') && !url.includes('x.com')) return null
  return {
    name: author.replace(/^@/, ''),
    handle,
    avatar: `https://unavatar.io/twitter/${author.replace(/^@/, '')}`,
    content: text,
    url,
    engagement: (raw.likes || 0) + (raw.retweets || 0),
    postedAt: raw.date || new Date().toISOString(),
    lang: raw.lang || 'ar',
  }
}

async function classifyArabic(pollTopic: string, posts: { content: string }[]): Promise<{ idx: number; relevant: boolean; stance: string }[]> {
  if (posts.length === 0) return []
  const resp = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    messages: [{
      role: 'system',
      content: `You classify Arabic social media posts about: "${pollTopic}".
Be EXTREMELY GENEROUS — if the post touches the topic at all (even tangentially), mark relevant=true.
Many posts will be in Arabic, Franco-Arabic (Arabizi), or a mix of Arabic/English/French.
Return JSON: { "results": [{ "idx": number, "relevant": boolean, "stance": "Supportive"|"Critical"|"Neutral" }] }`
    }, {
      role: 'user',
      content: posts.map((p, i) => `[${i}] ${p.content.slice(0, 400)}`).join('\n\n')
    }],
    response_format: { type: 'json_object' }
  })
  try {
    const parsed = JSON.parse(resp.choices[0].message.content || '{}')
    return parsed.results || parsed.classifications || []
  } catch { return posts.map((_, i) => ({ idx: i, relevant: true, stance: 'Neutral' })) }
}

async function main() {
  let totalInserted = 0

  for (const [pollId, queries] of Object.entries(ARABIC_QUERIES)) {
    const { data: poll } = await sb.from('polls').select('topic').eq('id', pollId).single()
    if (!poll) { console.log(`${pollId}: poll not found`); continue }

    const { data: ev } = await sb.from('poll_voices').select('author_handle').eq('poll_id', pollId)
    const existingHandles = new Set(ev?.map(v => v.author_handle) || [])
    const { count: existingCount } = await sb.from('poll_voices').select('id', { count: 'exact', head: true }).eq('poll_id', pollId)

    const allPosts: any[] = []
    for (const q of queries) {
      const raw = await scrape(q)
      const posts = raw.map(normalize).filter((p: any): p is NonNullable<typeof p> => p !== null && !existingHandles.has(p.handle))
      allPosts.push(...posts)
      console.log(`  [${pollId}] "${q.slice(0, 30)}": ${raw.length} raw → ${posts.length} valid`)
    }

    const unique = new Map<string, any>()
    for (const p of allPosts) if (!unique.has(p.handle)) unique.set(p.handle, p)
    const candidates = [...unique.values()].slice(0, 15)

    if (candidates.length === 0) { console.log(`${pollId}: no Arabic candidates`); continue }

    const classified = await classifyArabic(poll.topic, candidates)
    let inserted = 0
    for (const c of classified) {
      if (!c.relevant) continue
      const p = candidates[c.idx]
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
    totalInserted += inserted
    console.log(`${pollId}: +${inserted} Arabic voices (total now: ${(existingCount || 0) + inserted})`)
  }

  // Update total_voices for all polls
  console.log('\nUpdating total_voices...')
  const { data: allPolls } = await sb.from('polls').select('id').order('id')
  for (const p of (allPolls || []).filter(p => p.id.startsWith('lb-'))) {
    const { count } = await sb.from('poll_voices').select('id', { count: 'exact', head: true }).eq('poll_id', p.id)
    await sb.from('polls').update({ total_voices: count || 0 }).eq('id', p.id)
  }

  console.log(`\n=== DONE: ${totalInserted} Arabic voices added ===`)
}

main().catch(console.error)
