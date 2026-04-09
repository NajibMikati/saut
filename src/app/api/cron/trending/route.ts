import { NextResponse } from 'next/server'

export const maxDuration = 300

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  const validTokens = [process.env.CRON_SECRET, process.env.PIPELINE_SECRET].filter(Boolean)
  const token = authHeader?.replace('Bearer ', '')
  if (!token || !validTokens.includes(token)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.saut.app'
    const res = await fetch(`${baseUrl}/api/polls/trending-check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-make-secret': process.env.MAKE_WEBHOOK_SECRET!,
      },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(280_000),
    })

    const data = await res.json()
    console.log('[Cron/trending]', data.summary ?? data)
    return NextResponse.json({ success: true, ...data })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Cron/trending] failed:', msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
