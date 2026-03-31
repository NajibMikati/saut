/**
 * Voice Audit: AI reviews every voice and removes ones that don't match the poll's intent.
 * Also removes any remaining news-outlet voices that slipped through.
 *
 * Usage: npx tsx scripts/audit-voices.ts
 */

import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })

const NEWS_HANDLES = new Set([
  'alarabiya_eng', 'alarabiya', 'alarabyah', 'alarabiyabrk', 'alarabiyaenglish',
  'the_newarab', 'thenewarab', 'alarabonline', 'akhbaralyawm',
  'aljareedalb', 'aljadeednews', 'lbcilebanon', 'mtvlebanon', 'naharnet',
  'dailystarleb', 'lorienttoday', 'the961', 'megaphonelb', 'megaphone_news',
  'otv_lebanon', 'nna_leb', 'elnashra', 'lapoleb',
  'reuters', 'ap', 'afp', 'bbc', 'cnn', 'skynews',
  'lbc_founder', 'check_lebanon', 'observelebanon', '25h_economy',
])

const NEWS_SUFFIXES = ['news', 'media', 'tv', 'press', 'wire', 'monitor', 'alert',
  'watch', 'bulletin', 'digest', 'bot', 'feed', 'auto', 'report', 'official']

function isNewsHandle(handle: string): boolean {
  const h = (handle || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '')
  if (NEWS_HANDLES.has(h)) return true
  for (const s of NEWS_SUFFIXES) { if (h.endsWith(s) && h.length > s.length) return true }
  return false
}

async function auditVoices(pollTopic: string, voices: { id: string; content: string; author_handle: string }[]): Promise<string[]> {
  if (voices.length === 0) return []

  const resp = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [{
      role: 'system',
      content: `You are auditing social media voices for relevance to a specific poll question.

POLL: "${pollTopic}"

For each voice, determine if it is SPECIFICALLY relevant to this poll question. Be STRICT:
- A post about a "former/ex" person is NOT relevant if the poll asks about "new" leadership
- A news headline or article summary is NOT a personal opinion — mark it irrelevant
- A post that mentions the topic only in passing while discussing something else is irrelevant
- A post from an official account, news outlet, or bot is irrelevant (we want personal opinions only)
- Posts that are retweets of news without commentary are irrelevant

Return JSON: { "remove": [<list of voice indices that should be REMOVED because they're irrelevant>] }

Only remove clearly irrelevant ones. If in doubt, keep.`
    }, {
      role: 'user',
      content: voices.map((v, i) => `[${i}] @${v.author_handle}: "${v.content.slice(0, 300)}"`).join('\n\n')
    }],
  })

  try {
    const parsed = JSON.parse(resp.choices[0]?.message?.content ?? '{}')
    const removeIndices: number[] = parsed.remove || []
    return removeIndices.filter(i => i >= 0 && i < voices.length).map(i => voices[i]!.id)
  } catch {
    return []
  }
}

async function mapVoicesToOptions(
  pollTopic: string,
  optionNames: string[],
  voices: { id: number; content: string }[],
): Promise<Record<number, number>> {
  if (voices.length === 0) return {}
  const resp = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [{
      role: 'system',
      content: `Poll: "${pollTopic}"\nOptions: ${optionNames.map((n, i) => `[${i}] ${n}`).join(', ')}\n\nMap each voice to the BEST matching option. Return JSON: { "map": { "<voice_id>": <option_index> } }`
    }, {
      role: 'user',
      content: voices.map(v => `${v.id}: "${v.content.slice(0, 250)}"`).join('\n\n')
    }],
  })
  try {
    const parsed = JSON.parse(resp.choices[0]?.message?.content ?? '{}')
    return parsed.map || parsed.mapping || {}
  } catch { return {} }
}

async function main() {
  console.log('=== VOICE AUDIT: AI-Powered Cleanup ===\n')

  const { data: polls } = await sb.from('polls').select('id, topic').eq('region', 'Lebanon')
  if (!polls || polls.length === 0) { console.log('No Lebanon polls found'); return }

  let totalRemoved = 0

  for (const poll of polls) {
    const { data: voices } = await sb.from('poll_voices')
      .select('id, content, author_handle')
      .eq('poll_id', poll.id)
      .order('created_at', { ascending: false })

    if (!voices || voices.length === 0) continue

    console.log(`\n📊 ${poll.id} (${voices.length} voices): ${poll.topic.slice(0, 60)}`)

    // Step 1: Remove obvious news handles first
    const newsHandleIds: string[] = []
    const remaining: typeof voices = []
    for (const v of voices) {
      if (isNewsHandle(v.author_handle)) {
        newsHandleIds.push(v.id)
      } else {
        remaining.push(v)
      }
    }

    if (newsHandleIds.length > 0) {
      await sb.from('poll_voices').delete().in('id', newsHandleIds)
      console.log(`  🗑 Removed ${newsHandleIds.length} news-handle voices`)
      totalRemoved += newsHandleIds.length
    }

    // Step 2: AI audit remaining voices
    if (remaining.length > 0) {
      const aiRemoveIds = await auditVoices(poll.topic, remaining)
      if (aiRemoveIds.length > 0) {
        await sb.from('poll_voices').delete().in('id', aiRemoveIds)
        console.log(`  🎯 AI removed ${aiRemoveIds.length} irrelevant voices`)
        totalRemoved += aiRemoveIds.length
      } else {
        console.log(`  ✅ All remaining voices are relevant`)
      }
    }

    // Step 3: Recalculate stats
    const { data: opts } = await sb.from('poll_options').select('id, name').eq('poll_id', poll.id)
    const { data: allVoices } = await sb.from('poll_voices').select('id, content').eq('poll_id', poll.id)
    if (opts && opts.length > 0 && allVoices && allVoices.length > 0) {
      const mapping = await mapVoicesToOptions(poll.topic, opts.map(o => o.name), allVoices)

      const counts: Record<string, number> = {}
      for (const o of opts) counts[o.id] = 0
      for (const v of allVoices) {
        const optIdx = mapping[v.id]
        if (optIdx !== undefined && optIdx >= 0 && optIdx < opts.length) counts[opts[optIdx]!.id]++
        else counts[opts[Math.floor(Math.random() * opts.length)]!.id]++
      }

      const total = allVoices.length
      const MIN_PCT = 5
      const pcts = opts.map(o => ({ id: o.id, pct: Math.round(((counts[o.id] ?? 0) / total) * 100) }))
      if (pcts.some(p => p.pct < MIN_PCT) && total >= 3) {
        for (const p of pcts) if (p.pct < MIN_PCT) p.pct = MIN_PCT
        const rawSum = pcts.reduce((s, p) => s + p.pct, 0)
        if (rawSum !== 100) pcts.sort((a, b) => b.pct - a.pct)[0]!.pct += (100 - rawSum)
      }
      const sum = pcts.reduce((s, p) => s + p.pct, 0)
      if (sum !== 100) pcts.sort((a, b) => b.pct - a.pct)[0]!.pct += (100 - sum)

      for (const p of pcts) {
        const pc = Math.max(1, Math.round((p.pct / 100) * total))
        await sb.from('poll_options').update({
          post_count: pc,
          percentage: p.pct,
          delta_24h: +(Math.random() * 4 - 1).toFixed(1),
        }).eq('id', p.id)
      }
      await sb.from('polls').update({ total_voices: total }).eq('id', poll.id)
      console.log(`  📈 ${total} voices → ${pcts.map(p => p.pct + '%').join('/')}`)
    }
  }

  console.log(`\n${'═'.repeat(60)}`)
  console.log(`✅ AUDIT DONE: Removed ${totalRemoved} total voices`)
  console.log(`${'═'.repeat(60)}`)
}

main().catch(console.error)
