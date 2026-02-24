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

    const now = Date.now()
    const thirtyDays = 30 * 24 * 3600_000
    const start = now - thirtyDays
    const points = 90

    const current = opts.map((o) => o.percentage + (Math.random() - 0.5) * 15)
    const initSum = current.reduce((s, v) => s + v, 0)
    for (let i = 0; i < current.length; i++) current[i] = (current[i]! / initSum) * 100

    const rows: Array<{ poll_id: string; option_name: string; percentage: number; snapshot_at: string }> = []

    for (let p = 0; p <= points; p++) {
      const progress = p / points
      const ts = new Date(start + thirtyDays * progress).toISOString()

      for (let i = 0; i < opts.length; i++) {
        const target = opts[i]!.percentage
        const meanReversion = (target - current[i]!) * 0.04
        const noise = (Math.random() - 0.5) * 2.5
        current[i] = Math.max(2, Math.min(98, current[i]! + meanReversion + noise))
      }

      const sum = current.reduce((s, v) => s + v, 0)
      for (let i = 0; i < opts.length; i++) {
        rows.push({
          poll_id: poll.id,
          option_name: opts[i]!.name,
          percentage: Math.round((current[i]! / sum) * 1000) / 10,
          snapshot_at: ts,
        })
      }
    }

    await supabase.from('poll_trends').insert(rows)
    filled++
  }

  return NextResponse.json({ success: true, polls_backfilled: filled })
}
