import { NextResponse } from 'next/server'
import { reconcilePollFreshness } from '@/lib/pipeline/freshness'

export const maxDuration = 60

export async function POST(req: Request) {
  const secret = req.headers.get('x-admin-secret')
  if (!process.env.ADMIN_SECRET) {
    return NextResponse.json(
      { error: 'ADMIN_SECRET not configured on server' },
      { status: 500 }
    )
  }
  if (secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const result = await reconcilePollFreshness()
    return NextResponse.json({ ok: true, ...result })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
