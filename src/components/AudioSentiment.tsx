'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'

interface AudioResult {
  id: number
  transcript_id: string
  source_url: string
  source_title: string | null
  platform: string
  status: string
  overall_sentiment: string | null
  positive_pct: number
  negative_pct: number
  neutral_pct: number
  segment_count: number
  transcript_preview: string | null
  duration_seconds: number | null
}

interface AudioSentimentProps {
  pollId: string
  isPro: boolean
}

const SENTIMENT_COLORS = {
  POSITIVE: '#22C55E',
  NEGATIVE: '#EF4444',
  NEUTRAL: '#9CA3AF',
}

function formatDuration(seconds: number | null): string {
  if (!seconds) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function AudioSentiment({ pollId, isPro }: AudioSentimentProps) {
  const [results, setResults] = useState<AudioResult[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  const fetchResults = useCallback(async () => {
    try {
      const res = await fetch(`/api/polls/audio-sentiment?poll_id=${pollId}`)
      const data = await res.json() as { results?: AudioResult[] }
      setResults(data.results ?? [])
    } catch { /* ignore */ }
    setLoading(false)
  }, [pollId])

  useEffect(() => {
    fetchResults()

    const hasProcessing = results.some((r) => r.status === 'processing')
    if (!hasProcessing) return

    const interval = setInterval(fetchResults, 15000)
    return () => clearInterval(interval)
  }, [fetchResults, results])

  if (!isPro) {
    return (
      <div className="rounded-2xl bg-card p-6 border border-border relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-card/90 z-10 flex items-end justify-center pb-6">
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-badge border border-border">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">Pro</span>
            </div>
            <p className="text-[12px] text-muted mt-2">Audio sentiment analysis requires a Pro plan</p>
          </div>
        </div>
        <div className="opacity-30 pointer-events-none">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">Audio Sentiment</h2>
          </div>
          {[1, 2].map((i) => (
            <div key={i} className="py-3 flex gap-3">
              <div className="h-10 w-10 rounded-lg bg-badge shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-3/4 rounded bg-badge" />
                <div className="h-2 w-1/2 rounded bg-badge" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-card p-6 border border-border">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">Audio Sentiment</h2>
        </div>
        <div className="flex items-center gap-2 py-4 text-[12px] text-muted">
          <span className="h-3 w-3 border-2 border-muted border-t-transparent rounded-full animate-spin" />
          Loading audio analysis...
        </div>
      </div>
    )
  }

  if (results.length === 0) return null

  const completed = results.filter((r) => r.status === 'completed')
  const processing = results.filter((r) => r.status === 'processing')

  const avgPositive = completed.length > 0 ? completed.reduce((s, r) => s + r.positive_pct, 0) / completed.length : 0
  const avgNegative = completed.length > 0 ? completed.reduce((s, r) => s + r.negative_pct, 0) / completed.length : 0
  const avgNeutral = completed.length > 0 ? completed.reduce((s, r) => s + r.neutral_pct, 0) / completed.length : 0

  return (
    <div className="rounded-2xl bg-card p-6 border border-border">
      <div className="flex items-center gap-2 mb-4">
        <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">Audio Sentiment</h2>
        <span className="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded bg-badge text-text-tertiary">
          {completed.length}/{results.length}
        </span>
        {processing.length > 0 && (
          <span className="flex items-center gap-1 text-[10px] text-muted ml-auto">
            <span className="h-1.5 w-1.5 rounded-full bg-yellow-500 animate-pulse" />
            {processing.length} processing
          </span>
        )}
      </div>

      {/* Aggregate sentiment bar */}
      {completed.length > 0 && (
        <div className="mb-5">
          <div className="flex gap-0.5 h-2 rounded-full overflow-hidden mb-2">
            <motion.div
              className="rounded-l-full"
              style={{ backgroundColor: SENTIMENT_COLORS.POSITIVE }}
              initial={{ width: 0 }}
              animate={{ width: `${avgPositive}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
            <motion.div
              style={{ backgroundColor: SENTIMENT_COLORS.NEUTRAL }}
              initial={{ width: 0 }}
              animate={{ width: `${avgNeutral}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
            />
            <motion.div
              className="rounded-r-full"
              style={{ backgroundColor: SENTIMENT_COLORS.NEGATIVE }}
              initial={{ width: 0 }}
              animate={{ width: `${avgNegative}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] tabular-nums">
            <span style={{ color: SENTIMENT_COLORS.POSITIVE }}>{avgPositive.toFixed(1)}% positive</span>
            <span style={{ color: SENTIMENT_COLORS.NEUTRAL }}>{avgNeutral.toFixed(1)}% neutral</span>
            <span style={{ color: SENTIMENT_COLORS.NEGATIVE }}>{avgNegative.toFixed(1)}% negative</span>
          </div>
        </div>
      )}

      {/* Individual results */}
      <div className="space-y-0">
        {results.map((r, idx) => (
          <div
            key={r.transcript_id}
            className="py-3"
            style={{ borderBottom: idx < results.length - 1 ? '1px solid var(--color-border)' : 'none' }}
          >
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-badge flex items-center justify-center shrink-0">
                <span className="text-[14px]">▶</span>
              </div>
              <div className="min-w-0 flex-1">
                <button
                  className="text-left w-full"
                  onClick={() => setExpanded(expanded === r.transcript_id ? null : r.transcript_id)}
                >
                  <p className="text-[13px] font-medium line-clamp-2 text-text">
                    {r.source_title || 'Audio Analysis'}
                  </p>
                </button>
                <div className="flex items-center gap-2 mt-1">
                  {r.status === 'completed' ? (
                    <>
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: `${SENTIMENT_COLORS[r.overall_sentiment as keyof typeof SENTIMENT_COLORS] ?? SENTIMENT_COLORS.NEUTRAL}15`,
                          color: SENTIMENT_COLORS[r.overall_sentiment as keyof typeof SENTIMENT_COLORS] ?? SENTIMENT_COLORS.NEUTRAL,
                        }}
                      >
                        {r.overall_sentiment}
                      </span>
                      <span className="text-[11px] text-text-tertiary">{r.segment_count} segments</span>
                      {r.duration_seconds && (
                        <>
                          <span className="text-[11px] text-separator">&middot;</span>
                          <span className="text-[11px] text-text-tertiary">{formatDuration(r.duration_seconds)}</span>
                        </>
                      )}
                    </>
                  ) : r.status === 'processing' ? (
                    <span className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span className="h-2.5 w-2.5 border border-muted border-t-transparent rounded-full animate-spin" />
                      Transcribing...
                    </span>
                  ) : (
                    <span className="text-[11px] text-red-500">Analysis failed</span>
                  )}
                </div>

                {/* Expanded details */}
                {expanded === r.transcript_id && r.status === 'completed' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="mt-3 overflow-hidden"
                  >
                    {/* Mini sentiment bar */}
                    <div className="flex gap-0.5 h-1.5 rounded-full overflow-hidden mb-2">
                      <div style={{ width: `${r.positive_pct}%`, backgroundColor: SENTIMENT_COLORS.POSITIVE }} className="rounded-l-full" />
                      <div style={{ width: `${r.neutral_pct}%`, backgroundColor: SENTIMENT_COLORS.NEUTRAL }} />
                      <div style={{ width: `${r.negative_pct}%`, backgroundColor: SENTIMENT_COLORS.NEGATIVE }} className="rounded-r-full" />
                    </div>
                    <div className="flex items-center gap-3 text-[10px] tabular-nums text-muted mb-2">
                      <span>{r.positive_pct.toFixed(1)}% pos</span>
                      <span>{r.neutral_pct.toFixed(1)}% neu</span>
                      <span>{r.negative_pct.toFixed(1)}% neg</span>
                    </div>
                    {r.transcript_preview && (
                      <p className="text-[11px] text-text-secondary leading-relaxed line-clamp-4 italic">
                        &ldquo;{r.transcript_preview}&rdquo;
                      </p>
                    )}
                    <a
                      href={r.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-2 text-[11px] text-muted hover:underline"
                    >
                      Watch source →
                    </a>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
