/**
 * AssemblyAI — audio transcription + sentiment analysis.
 * Pro-only: Auto-analyzes YouTube/video content for poll topics.
 *
 * Flow: searchYouTube → submitTranscript (with webhook) → webhook receives results → store in DB
 *
 * Docs: https://www.assemblyai.com/docs
 */

import { flags } from './flags'

export interface TranscriptResult {
  id: string
  text: string
  sentiment_analysis: SentimentSegment[]
  status: 'completed' | 'processing' | 'error'
  audio_duration: number | null
}

export interface SentimentSegment {
  text: string
  start: number
  end: number
  sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL'
  confidence: number
}

export interface SentimentSummary {
  positive_pct: number
  negative_pct: number
  neutral_pct: number
  overall: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL'
  segment_count: number
}

export function isEnabled(): boolean {
  return flags.assemblyai
}

/**
 * Submit audio URL for transcription + sentiment analysis.
 * Uses webhook callback so we don't need to poll.
 */
export async function submitTranscript(
  audioUrl: string,
  webhookUrl?: string,
): Promise<string | null> {
  if (!flags.assemblyai) return null

  const key = process.env.ASSEMBLYAI_KEY!
  const body: Record<string, unknown> = {
    audio_url: audioUrl,
    sentiment_analysis: true,
  }
  if (webhookUrl) {
    body.webhook_url = webhookUrl
  }

  try {
    const res = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        'Authorization': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    })

    if (!res.ok) return null
    const data = await res.json() as { id?: string }
    return data.id ?? null
  } catch {
    return null
  }
}

/**
 * Fetch transcript result by ID. Used as fallback if webhook fails.
 */
export async function getTranscript(transcriptId: string): Promise<TranscriptResult | null> {
  if (!flags.assemblyai) return null

  const key = process.env.ASSEMBLYAI_KEY!
  try {
    const res = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
      headers: { 'Authorization': key },
      signal: AbortSignal.timeout(10000),
    })

    if (!res.ok) return null
    const data = await res.json() as {
      id: string
      status: string
      text?: string
      audio_duration?: number
      sentiment_analysis_results?: SentimentSegment[]
    }

    if (data.status === 'completed') {
      return {
        id: data.id,
        text: data.text ?? '',
        sentiment_analysis: data.sentiment_analysis_results ?? [],
        status: 'completed',
        audio_duration: data.audio_duration ?? null,
      }
    }

    return {
      id: data.id,
      text: '',
      sentiment_analysis: [],
      status: data.status === 'error' ? 'error' : 'processing',
      audio_duration: null,
    }
  } catch {
    return null
  }
}

/**
 * Compute aggregate sentiment from segments.
 */
export function summarizeSentiment(segments: SentimentSegment[]): SentimentSummary {
  if (segments.length === 0) {
    return { positive_pct: 0, negative_pct: 0, neutral_pct: 100, overall: 'NEUTRAL', segment_count: 0 }
  }

  let pos = 0, neg = 0, neu = 0
  for (const s of segments) {
    if (s.sentiment === 'POSITIVE') pos++
    else if (s.sentiment === 'NEGATIVE') neg++
    else neu++
  }

  const total = segments.length
  const posPct = Math.round((pos / total) * 1000) / 10
  const negPct = Math.round((neg / total) * 1000) / 10
  const neuPct = Math.round((100 - posPct - negPct) * 10) / 10

  let overall: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' = 'NEUTRAL'
  if (posPct > negPct && posPct > neuPct) overall = 'POSITIVE'
  else if (negPct > posPct && negPct > neuPct) overall = 'NEGATIVE'

  return { positive_pct: posPct, negative_pct: negPct, neutral_pct: neuPct, overall, segment_count: total }
}
