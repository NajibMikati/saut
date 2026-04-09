import { NextRequest, NextResponse } from 'next/server'
import { createHmac } from 'crypto'
import { getTranscript, summarizeSentiment } from '@/lib/apis/assemblyai'
import { updateAudioSentiment } from '@/lib/poll-store'

function verifySignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature) return false
  const expected = createHmac('sha256', secret).update(body).digest('hex')
  return signature === expected
}

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.ASSEMBLYAI_WEBHOOK_SECRET
  let parsed: { transcript_id?: string; status?: string }
  if (webhookSecret) {
    const body = await req.text()
    const signature = req.headers.get('x-assemblyai-signature')
    if (!verifySignature(body, signature, webhookSecret)) {
      console.error('[assemblyai-webhook] Invalid signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    parsed = JSON.parse(body) as { transcript_id?: string; status?: string }
  } else {
    parsed = await req.json() as { transcript_id?: string; status?: string }
  }

  try {
    const transcriptId = parsed.transcript_id
    if (!transcriptId) {
      return NextResponse.json({ error: 'missing transcript_id' }, { status: 400 })
    }

    if (parsed.status === 'error') {
      await updateAudioSentiment(transcriptId, { status: 'error' })
      return NextResponse.json({ ok: true })
    }

    if (parsed.status !== 'completed') {
      return NextResponse.json({ ok: true, status: parsed.status })
    }

    const result = await getTranscript(transcriptId)
    if (!result || result.status !== 'completed') {
      return NextResponse.json({ ok: true, status: 'still_processing' })
    }

    const summary = summarizeSentiment(result.sentiment_analysis)

    await updateAudioSentiment(transcriptId, {
      status: 'completed',
      overall_sentiment: summary.overall,
      positive_pct: summary.positive_pct,
      negative_pct: summary.negative_pct,
      neutral_pct: summary.neutral_pct,
      segment_count: summary.segment_count,
      segments: result.sentiment_analysis.slice(0, 50),
      transcript_preview: result.text.slice(0, 500) || undefined,
      duration_seconds: result.audio_duration ?? undefined,
    })

    return NextResponse.json({ ok: true, status: 'completed' })
  } catch (err) {
    console.error('[assemblyai-webhook]', err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}
