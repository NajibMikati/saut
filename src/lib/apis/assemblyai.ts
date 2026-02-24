/**
 * AssemblyAI — audio transcription + sentiment analysis.
 * B2B feature: voice sentiment from audio/video sources.
 * Stubbed for now — will be activated when B2B dashboards ship.
 *
 * Docs: https://www.assemblyai.com/docs
 */

import { flags } from './flags'

export interface TranscriptResult {
  id: string
  text: string
  sentiment_analysis: SentimentSegment[]
  status: 'completed' | 'processing' | 'error'
}

export interface SentimentSegment {
  text: string
  start: number
  end: number
  sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL'
  confidence: number
}

export function isEnabled(): boolean {
  return flags.assemblyai
}

/**
 * Submit audio URL for transcription + sentiment analysis.
 * Returns transcript ID for polling.
 */
export async function submitTranscript(audioUrl: string): Promise<string | null> {
  if (!flags.assemblyai) return null

  const key = process.env.ASSEMBLYAI_KEY!
  try {
    const res = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        'Authorization': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audio_url: audioUrl,
        sentiment_analysis: true,
      }),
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
 * Poll for transcript result. Returns null if still processing.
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
      sentiment_analysis_results?: SentimentSegment[]
    }

    if (data.status === 'completed') {
      return {
        id: data.id,
        text: data.text ?? '',
        sentiment_analysis: data.sentiment_analysis_results ?? [],
        status: 'completed',
      }
    }

    return {
      id: data.id,
      text: '',
      sentiment_analysis: [],
      status: data.status === 'error' ? 'error' : 'processing',
    }
  } catch {
    return null
  }
}
