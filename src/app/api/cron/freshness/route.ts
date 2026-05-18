import { NextResponse } from 'next/server'
import { reconcilePollFreshness } from '@/lib/pipeline/freshness'

export const maxDuration = 60

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  const validTokens = [process.env.CRON_SECRET, process.env.PIPELINE_SECRET].filter(Boolean)
  const token = authHeader?.replace('Bearer ', '')
  if (!token || !validTokens.includes(token)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const result = await reconcilePollFreshness()
    return NextResponse.json({ success: true, ...result })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Cron/freshness] failed:', msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
