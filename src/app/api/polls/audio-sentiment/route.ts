import { NextRequest, NextResponse } from 'next/server'
import { flags } from '@/lib/apis/flags'
import { searchYouTube } from '@/lib/apis/sociavault'
import { submitTranscript } from '@/lib/apis/assemblyai'
import { insertAudioSentiment, getAudioSentiment } from '@/lib/poll-store'
import { rateLimit, rateLimitResponse, getIPFromRequest } from '@/lib/rate-limit'

const MAX_VIDEOS = 3

/**
 * POST: Submit audio sentiment jobs for a poll topic.
 * Finds YouTube videos via SociaVault, submits each to AssemblyAI.
 */
export async function POST(req: NextRequest) {
  const ip = getIPFromRequest(req)
  const { success } = rateLimit(`audio:${ip}`, { maxRequests: 5, windowMs: 60_000 })
  if (!success) return rateLimitResponse()

  try {
    const body = await req.json() as { poll_id?: string; topic?: string }
    const { poll_id, topic } = body

    if (!poll_id || !topic) {
      return NextResponse.json({ error: 'poll_id and topic required' }, { status: 400 })
    }

    if (!flags.assemblyai) {
      return NextResponse.json({ error: 'AssemblyAI not configured' }, { status: 503 })
    }

    const existing = await getAudioSentiment(poll_id)
    if (existing.length >= MAX_VIDEOS) {
      return NextResponse.json({ ok: true, message: 'already has audio analysis', count: existing.length })
    }

    const videos = await searchYouTube(topic, MAX_VIDEOS)
    if (videos.length === 0) {
      return NextResponse.json({ ok: true, message: 'no videos found', count: 0 })
    }

    const origin = req.headers.get('origin') || req.headers.get('host') || ''
    const protocol = origin.startsWith('http') ? '' : 'https://'
    const webhookUrl = `${protocol}${origin}/api/webhooks/assemblyai`

    const submitted: string[] = []

    for (const video of videos) {
      const existingUrls = new Set(existing.map((e) => e.source_url))
      if (existingUrls.has(video.url)) continue

      const transcriptId = await submitTranscript(video.url, webhookUrl)
      if (!transcriptId) continue

      await insertAudioSentiment({
        poll_id,
        transcript_id: transcriptId,
        source_url: video.url,
        source_title: video.title,
        platform: 'youtube',
      })

      submitted.push(transcriptId)
    }

    return NextResponse.json({
      ok: true,
      submitted: submitted.length,
      transcript_ids: submitted,
    })
  } catch (err) {
    console.error('[audio-sentiment]', err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}

/**
 * GET: Fetch audio sentiment results for a poll.
 */
export async function GET(req: NextRequest) {
  const pollId = req.nextUrl.searchParams.get('poll_id')
  if (!pollId) {
    return NextResponse.json({ error: 'poll_id required' }, { status: 400 })
  }

  const results = await getAudioSentiment(pollId)
  return NextResponse.json({ ok: true, results })
}
