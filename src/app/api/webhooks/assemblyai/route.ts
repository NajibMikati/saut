import { NextRequest, NextResponse } from 'next/server'
import { getTranscript, summarizeSentiment } from '@/lib/apis/assemblyai'
import { updateAudioSentiment } from '@/lib/poll-store'

/**
 * AssemblyAI webhook — called when transcript processing completes.
 * Updates poll_audio_sentiment with results.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      transcript_id?: string
      status?: string
    }

    const transcriptId = body.transcript_id
    if (!transcriptId) {
      return NextResponse.json({ error: 'missing transcript_id' }, { status: 400 })
    }

    if (body.status === 'error') {
      await updateAudioSentiment(transcriptId, { status: 'error' })
      return NextResponse.json({ ok: true })
    }

    if (body.status !== 'completed') {
      return NextResponse.json({ ok: true, status: body.status })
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
