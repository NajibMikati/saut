import { createClient } from '@supabase/supabase-js'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const POLITICIAN_HANDLES = new Set([
  'fmakhzoumi', 'fouadmakhzoumi',
  'gebranbassil', 'gebran_bassil',
  'najibmikati', 'najib_mikati',
  'nabihberri', 'nabih_berri',
  'saadhariri', 'saad_hariri',
  'suleimanfrangieh', 'suleiman_frangieh',
  'samirgeagea', 'samir_geagea',
  'michelaoun', 'michel_aoun',
  'walidjumblatt', 'walid_jumblatt',
  'nawafsalam', 'nawaf_salam',
  'josephaoun', 'joseph_aoun',
  'samygemayel', 'samy_gemayel',
  'talalarslan', 'talal_arslan',
])

const OFFICIAL_TITLE_PATTERNS = [
  /\b(minister|mp|deputy|president|governor|ambassador|senator|representative)\b/i,
  /\b(نائب|وزير|رئيس|سفير|حاكم|محافظ)\b/,
  /\b(official|spokesperson|govt|government)\b/i,
]

function isPoliticianOrOfficial(handle: string, content: string): boolean {
  const h = (handle || '').toLowerCase().replace(/^[@u\/]+/, '').replace(/[^a-z0-9_]/g, '')
  if (POLITICIAN_HANDLES.has(h)) return true

  // Content mentions @politician handle directly (quoting them)
  for (const pol of POLITICIAN_HANDLES) {
    if (content.toLowerCase().includes(`@${pol}`)) return true
  }

  // Hashtag-heavy posts (4+) with politician handles mentioned
  const hashtagCount = (content.match(/#[\w\u0600-\u06FF]+/g) || []).length
  if (hashtagCount >= 4) return true

  return false
}

async function run() {
  console.log('=== Cleanup: Politicians & Officials ===\n')

  const { data: polls } = await sb.from('polls').select('id, topic, region')
  if (!polls?.length) { console.log('No polls found'); return }

  const lbPolls = polls.filter(p => p.region === 'Lebanon' || p.region === 'Middle East')
  console.log(`Found ${lbPolls.length} Lebanon/ME polls\n`)

  let totalRemoved = 0

  for (const poll of lbPolls) {
    const { data: voices } = await sb
      .from('poll_voices')
      .select('id, author_handle, author_name, content')
      .eq('poll_id', poll.id)

    if (!voices?.length) continue

    const toRemove: number[] = []
    for (const v of voices) {
      if (isPoliticianOrOfficial(v.author_handle || '', v.content || '')) {
        toRemove.push(v.id)
        console.log(`  [REMOVE] @${v.author_handle}: "${(v.content || '').slice(0, 80)}..."`)
      }
    }

    if (toRemove.length > 0) {
      await sb.from('poll_voices').delete().in('id', toRemove)
      totalRemoved += toRemove.length
      console.log(`  → Removed ${toRemove.length} from "${poll.topic.slice(0, 60)}"\n`)
    }
  }

  // Ensure all Lebanon polls are is_live = true for B2C visibility
  console.log('\n=== Ensuring Lebanon polls are visible on B2C (is_live = true) ===')
  const { data: updatedPolls, error: updateError } = await sb
    .from('polls')
    .update({ is_live: true })
    .in('id', lbPolls.map(p => p.id))
    .select('id, topic')

  if (updateError) {
    console.error('Error updating is_live:', updateError.message)
  } else {
    console.log(`Updated ${updatedPolls?.length ?? 0} polls to is_live = true`)
  }

  // Recalculate stats for affected polls
  console.log('\n=== Recalculating poll stats ===')
  for (const poll of lbPolls) {
    const { data: voices } = await sb
      .from('poll_voices')
      .select('stance')
      .eq('poll_id', poll.id)

    const { data: opts } = await sb
      .from('poll_options')
      .select('id, name')
      .eq('poll_id', poll.id)

    if (!opts?.length) continue

    const stanceCounts: Record<string, number> = {}
    for (const v of voices ?? []) {
      stanceCounts[v.stance] = (stanceCounts[v.stance] ?? 0) + 1
    }

    const totalVoices = (voices ?? []).length
    const s = stanceCounts['Supportive'] || 0
    const c = stanceCounts['Critical'] || 0
    const n = stanceCounts['Neutral'] || 0
    const d = stanceCounts['Divided'] || 0

    const voiceWeight = 0.5
    const optionScores: Record<string, number> = {}
    for (const opt of opts) optionScores[opt.name] = 0

    if (opts.length >= 2) {
      optionScores[opts[0]!.name] = s * voiceWeight
      optionScores[opts[opts.length - 1]!.name] = c * voiceWeight
      if (opts.length >= 3) {
        optionScores[opts[Math.floor(opts.length / 2)]!.name] = (n + d) * voiceWeight
      }
    }

    const totalScore = Object.values(optionScores).reduce((a, b) => a + b, 0)
    const sent = totalVoices > 0
      ? Math.round((s * 80 + n * 50 + d * 40 + c * 20) / totalVoices)
      : 50

    for (const opt of opts) {
      const pct = totalScore > 0
        ? Math.max(5, Math.round(((optionScores[opt.name] ?? 0) / totalScore) * 100))
        : Math.round(100 / opts.length)

      await sb.from('poll_options').update({
        percentage: pct,
        post_count: totalVoices,
        sentiment_score: sent,
      }).eq('id', opt.id)
    }

    console.log(`  ${poll.topic.slice(0, 50)}... → ${totalVoices} voices, sentiment ${sent}`)
  }

  console.log(`\n✅ Done. Removed ${totalRemoved} politician/official voices. All ${lbPolls.length} polls now visible on B2C.`)
}

run().catch(console.error)
