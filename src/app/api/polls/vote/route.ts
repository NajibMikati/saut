import { NextRequest, NextResponse } from 'next/server'
import { castVote, getVoteCounts, getTotalVotes } from '@/lib/poll-store'
import { auth } from '@clerk/nextjs/server'

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  )
}

async function geolocateIP(ip: string): Promise<{ country: string; countryCode: string; city: string } | null> {
  if (ip === 'unknown' || ip === '127.0.0.1' || ip.startsWith('192.168.')) return null
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=country,countryCode,city`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { pollId, optionName } = await req.json()
    if (!pollId || !optionName) {
      return NextResponse.json({ error: 'Missing pollId or optionName' }, { status: 400 })
    }

    const ip = getClientIP(req)
    const geo = await geolocateIP(ip)

    await castVote(pollId, userId, optionName)
    const [counts, total] = await Promise.all([getVoteCounts(pollId), getTotalVotes(pollId)])

    if (geo) {
      console.log(`[vote] ${pollId} from ${geo.city}, ${geo.country} (${geo.countryCode}) — IP: ${ip}`)
    }

    return NextResponse.json({
      success: true,
      counts,
      total,
      voted: optionName,
      geo: geo ? { country: geo.country, countryCode: geo.countryCode, city: geo.city } : null,
    })
  } catch (err) {
    console.error('[vote] error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to vote' },
      { status: 500 },
    )
  }
}
