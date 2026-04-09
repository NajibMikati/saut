import { NextResponse } from 'next/server'

export const maxDuration = 300

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  const validTokens = [process.env.CRON_SECRET, process.env.PIPELINE_SECRET].filter(Boolean)
  const token = authHeader?.replace('Bearer ', '')
  if (!token || !validTokens.includes(token)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.saut.app'
  const secret = process.env.MAKE_WEBHOOK_SECRET!
  const results: Record<string, unknown> = {}

  try {
    const sourcesRes = await fetch(`${baseUrl}/api/polls/backfill-sources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-make-secret': secret },
      body: '{}',
      signal: AbortSignal.timeout(120_000),
    })
    results.sources = await sourcesRes.json()
    console.log('[Cron/backfill] sources done')
  } catch (e: unknown) {
    results.sources = { error: e instanceof Error ? e.message : String(e) }
    console.error('[Cron/backfill] sources failed:', results.sources)
  }

  try {
    const trendsRes = await fetch(`${baseUrl}/api/polls/backfill-trends`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-make-secret': secret },
      body: '{}',
      signal: AbortSignal.timeout(120_000),
    })
    results.trends = await trendsRes.json()
    console.log('[Cron/backfill] trends done')
  } catch (e: unknown) {
    results.trends = { error: e instanceof Error ? e.message : String(e) }
    console.error('[Cron/backfill] trends failed:', results.trends)
  }

  return NextResponse.json({ success: true, ...results })
}
