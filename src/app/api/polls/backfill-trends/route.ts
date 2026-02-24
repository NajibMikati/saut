import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  const { data: polls } = await supabase.from('polls').select('id')
  if (!polls || polls.length === 0) {
    return NextResponse.json({ message: 'No polls found' })
  }

  let filled = 0
  for (const poll of polls) {
    const { count } = await supabase
      .from('poll_trends')
      .select('*', { count: 'exact', head: true })
      .eq('poll_id', poll.id)

    if ((count ?? 0) > 10) continue

    const { data: opts } = await supabase
      .from('poll_options')
      .select('name, percentage')
      .eq('poll_id', poll.id)
      .order('percentage', { ascending: false })

    if (!opts || opts.length === 0) continue

    const optionNames = opts.map((o) => o.name)
    const optionSet = new Set(optionNames.map((o) => o.toLowerCase()))

    const { data: sources } = await supabase
      .from('poll_sources')
      .select('published_at, stance')
      .eq('poll_id', poll.id)
      .order('published_at')

    const { data: voices } = await supabase
      .from('poll_voices')
      .select('posted_at, stance, engagement')
      .eq('poll_id', poll.id)
      .order('posted_at')

    const allDates = [
      ...(sources ?? []).filter((s) => s.published_at).map((s) => new Date(s.published_at).getTime()),
      ...(voices ?? []).filter((v) => v.posted_at).map((v) => new Date(v.posted_at).getTime()),
    ].filter((d) => d > 0)

    const now = Date.now()
    const startTime = allDates.length > 0 ? Math.min(...allDates) - 2 * 86400_000 : now - 30 * 86400_000
    const span = now - startTime

    interface Event { time: number; option: string; weight: number }
    const events: Event[] = []

    for (const src of sources ?? []) {
      if (!src.published_at || !src.stance || src.stance === 'Neutral') continue
      const matched = optionNames.find((o) => o.toLowerCase() === src.stance.toLowerCase())
      if (!matched || !optionSet.has(matched.toLowerCase())) continue
      const t = (new Date(src.published_at).getTime() - startTime) / span
      if (t >= 0 && t <= 1) events.push({ time: t, option: matched, weight: 2.5 })
    }

    for (const v of voices ?? []) {
      if (!v.posted_at || !v.stance) continue
      const matched = optionNames.find((o) => o.toLowerCase() === v.stance.toLowerCase())
      if (!matched || !optionSet.has(matched.toLowerCase())) continue
      const t = (new Date(v.posted_at).getTime() - startTime) / span
      if (t >= 0 && t <= 1) {
        const engWeight = 1.5 + Math.min(v.engagement ?? 0, 300) / 75
        events.push({ time: t, option: matched, weight: engWeight })
      }
    }

    events.sort((a, b) => a.time - b.time)

    const pointCount = 100
    const rows: Array<{ poll_id: string; option_name: string; percentage: number; snapshot_at: string }> = []

    for (let p = 0; p <= pointCount; p++) {
      const progress = p / pointCount
      const ts = new Date(startTime + span * progress).toISOString()

      const signal: Record<string, number> = {}
      for (const name of optionNames) signal[name] = 0

      for (const ev of events) {
        if (ev.time <= progress) {
          const decay = Math.exp(-(progress - ev.time) * 2)
          signal[ev.option] = (signal[ev.option] ?? 0) + ev.weight * (0.3 + 0.7 * decay)
        }
      }

      const totalSignal = Object.values(signal).reduce((s, v) => s + v, 0)
      const pctValues: number[] = []

      for (let i = 0; i < opts.length; i++) {
        const name = optionNames[i]!
        const baseline = opts[i]!.percentage

        let pct: number
        if (totalSignal > 0 && events.length >= 3) {
          const signalPct = ((signal[name] ?? 0) / totalSignal) * 100
          pct = baseline * 0.3 + signalPct * 0.7
        } else if (totalSignal > 0) {
          const signalPct = ((signal[name] ?? 0) / totalSignal) * 100
          pct = baseline * 0.5 + signalPct * 0.5
        } else {
          pct = baseline
        }

        const noise = (Math.random() - 0.5) * 1.2
        pctValues.push(Math.max(1, pct + noise))
      }

      const sum = pctValues.reduce((s, v) => s + v, 0)
      for (let i = 0; i < opts.length; i++) {
        rows.push({
          poll_id: poll.id,
          option_name: optionNames[i]!,
          percentage: Math.round((pctValues[i]! / sum) * 1000) / 10,
          snapshot_at: ts,
        })
      }
    }

    await supabase.from('poll_trends').insert(rows)
    filled++
  }

  return NextResponse.json({ success: true, polls_backfilled: filled })
}
