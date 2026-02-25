'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { formatNumber, formatDelta, deltaColor, cn, timeAgo } from '@/lib/utils'
import { POLL_COLORS } from '@/lib/constants'
import { TrendChart } from '@/components/TrendChart'
import { AudioSentiment } from '@/components/AudioSentiment'

interface CountryFlag {
  name: string
  flag: string
  cca2: string
}

interface MarketOddsData {
  title: string
  platform: string
  yesPrice: number
  url: string
}

interface CommentData {
  id: number
  userName: string
  userAvatar: string | null
  content: string
  optionName: string | null
  likes: number
  createdAt: string
}

interface PollDetailClientProps {
  poll: Poll
  result: PollResult
  trends: PollTrend[]
  sources: SeedSource[]
  voices: SeedVoice[]
  relatedPolls: Poll[]
  relatedOptions: Record<string, PollOption[]>
  hasAudio?: boolean
  isPro?: boolean
  countries?: CountryFlag[]
  marketOdds?: MarketOddsData[]
  userVote?: string | null
  voteCounts?: Record<string, number>
  voteTotal?: number
  isSignedIn?: boolean
  comments?: CommentData[]
}

const OPT_COLORS = ['#3B82F6', '#6366F1', '#F59E0B', '#10B981']

export function PollDetailClient({
  poll,
  result,
  trends,
  sources,
  voices,
  relatedPolls,
  relatedOptions,
  hasAudio = false,
  isPro = false,
  countries = [],
  marketOdds = [],
  userVote: initialUserVote = null,
  voteCounts: initialVoteCounts = {},
  voteTotal: initialVoteTotal = 0,
  isSignedIn = false,
  comments: initialComments = [],
}: PollDetailClientProps): React.ReactElement {
  const [selectedOption, setSelectedOption] = useState<string | null>(initialUserVote)
  const [geoFlag, setGeoFlag] = useState<string>('')
  const [showAllSources, setShowAllSources] = useState(false)
  const [hasVoted, setHasVoted] = useState(!!initialUserVote)
  const [voteCounts, setVoteCounts] = useState(initialVoteCounts)
  const [voteTotal, setVoteTotal] = useState(initialVoteTotal)
  const [isVoting, setIsVoting] = useState(false)
  const [comments, setComments] = useState<CommentData[]>(initialComments)
  const [commentText, setCommentText] = useState('')
  const [isCommenting, setIsCommenting] = useState(false)
  const [showCommentBox, setShowCommentBox] = useState(false)

  const { options } = result
  const optionNames = options.map((o) => o.name)
  const leading = options[0]
  const totalAnalysisPosts = result.total_posts

  const timeSince = useMemo(() => timeAgo(poll.created_at), [poll.created_at])
  const hasRealVoices = voices.some((v) => v.url)

  useEffect(() => {
    fetch('/api/geo')
      .then((r) => r.json())
      .then((d: { country_flag?: string }) => { if (d.country_flag) setGeoFlag(d.country_flag) })
      .catch(() => {})
  }, [])

  const handleVote = useCallback(async () => {
    if (!selectedOption || isVoting) return
    if (!isSignedIn) {
      window.location.href = '/sign-in'
      return
    }
    setIsVoting(true)
    try {
      const res = await fetch('/api/polls/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: poll.id, optionName: selectedOption }),
      })
      const data = await res.json()
      if (data.success) {
        setHasVoted(true)
        setVoteCounts(data.counts)
        setVoteTotal(data.total)
        setShowCommentBox(true)
      }
    } catch {
      // fail silently
    } finally {
      setIsVoting(false)
    }
  }, [selectedOption, isVoting, isSignedIn, poll.id])

  const handleComment = useCallback(async () => {
    if (!commentText.trim() || isCommenting) return
    setIsCommenting(true)
    try {
      const res = await fetch('/api/polls/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: poll.id, content: commentText.trim(), optionName: selectedOption }),
      })
      const data = await res.json()
      if (data.success && data.comment) {
        setComments((prev) => [{
          id: data.comment.id,
          userName: data.comment.user_name,
          userAvatar: data.comment.user_avatar,
          content: data.comment.content,
          optionName: data.comment.option_name,
          likes: 0,
          createdAt: data.comment.created_at,
        }, ...prev])
        setCommentText('')
        setShowCommentBox(false)
      }
    } catch {
      // fail silently
    } finally {
      setIsCommenting(false)
    }
  }, [commentText, isCommenting, poll.id, selectedOption])

  function commentTimeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60_000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  }

  const visibleSources = showAllSources ? sources : sources.slice(0, 5)

  return (
    <div className="bg-bg min-h-screen">
      {/* Top nav */}
      <div className="border-b border-border">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link href="/" className="text-[13px] text-text-tertiary hover:text-text transition-colors">
            ← Back
          </Link>
          <div className="flex items-center gap-1.5 text-[13px] text-text-tertiary">
            {countries.length > 0 && (
              <span className="flex items-center gap-0.5 text-base" title={countries.map((c) => c.name).join(', ')}>
                {countries.map((c) => <span key={c.cca2}>{c.flag}</span>)}
              </span>
            )}
            <span>{poll.category}</span>
            {poll.is_live && (
              <>
                <span className="text-separator">&middot;</span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#3B82F6' }} />
                  DYNAMIC
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1080px] px-4 sm:px-6">
        {/* Header */}
        <div className="pt-6 sm:pt-8 pb-2 flex items-start gap-4">
          {poll.image_url && (
            <div className="hidden sm:block shrink-0 w-[72px] h-[72px] rounded-xl overflow-hidden border border-border">
              <img src={poll.image_url} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <h1 className="text-[24px] sm:text-[32px] font-bold leading-tight tracking-tight text-text max-w-[720px]">
            {poll.topic}
          </h1>
        </div>

        {/* Leading stat */}
        <div className="flex items-baseline gap-3 pb-6">
          <span className="text-[42px] sm:text-[56px] font-bold tabular-nums tracking-tight text-text" style={{ lineHeight: 1 }}>
            {leading?.percentage ?? 0}%
          </span>
          {leading && (
            <span className={cn('text-[16px] sm:text-[18px] font-semibold tabular-nums', deltaColor(leading.delta_24h))}>
              {leading.delta_24h > 0 ? '▲' : leading.delta_24h < 0 ? '▼' : ''} {Math.abs(leading.delta_24h).toFixed(1)}
            </span>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main */}
          <div className="flex-1 min-w-0">
            {/* Chart — THE hero */}
            <div className="pb-4">
              <TrendChart trends={trends} optionNames={optionNames} height={380} accentColor={OPT_COLORS[0]} />
            </div>

            {/* Volume / meta strip */}
            <div className="flex items-center gap-4 pb-6 border-b border-border flex-wrap">
              <span className="text-[13px] text-text-tertiary tabular-nums">{formatNumber(totalAnalysisPosts)} vol</span>
              {sources.length > 0 && (
                <span className="text-[13px] text-text-tertiary tabular-nums">{sources.length} sources</span>
              )}
              {voices.length > 0 && (
                <span className="text-[13px] text-text-tertiary tabular-nums">{voices.length} voices</span>
              )}
              <span className="text-[13px] text-text-tertiary">Active {timeSince}</span>
            </div>

            {/* Options */}
            <div className="py-6 border-b border-border">
              <h2 className="text-[13px] font-semibold text-text-tertiary mb-4">Outcome</h2>
              <div className="space-y-3">
                {options.map((opt, i) => {
                  const color = OPT_COLORS[i % OPT_COLORS.length]!
                  const isLeading = i === 0
                  return (
                    <div key={opt.name} className="flex items-center gap-4">
                      <div className="flex items-center gap-2 min-w-[140px] sm:min-w-[180px]">
                        <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
                        <span className={cn('text-[15px] tabular-nums', isLeading ? 'font-bold text-text' : 'font-medium text-text-secondary')}>
                          {opt.name}
                        </span>
                      </div>
                      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-border)' }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ backgroundColor: color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${opt.percentage}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut', delay: i * 0.06 }}
                        />
                      </div>
                      <div className="flex items-center gap-2 tabular-nums shrink-0">
                        <span className={cn('text-[15px]', isLeading ? 'font-bold text-text' : 'font-medium text-text-secondary')}>
                          {opt.percentage}%
                        </span>
                        <span className={cn('text-[11px] font-medium', deltaColor(opt.delta_24h))}>
                          {formatDelta(opt.delta_24h)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Summary */}
            {poll.community_summary && (
              <div className="py-6 border-b border-border">
                <h2 className="text-[13px] font-semibold text-text-tertiary mb-3">Summary</h2>
                <p className="text-[14px] leading-relaxed text-text-secondary max-w-[640px]">
                  {poll.community_summary}
                </p>
              </div>
            )}

            {/* Sources */}
            {sources.length > 0 && (
              <div className="py-6 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[13px] font-semibold text-text-tertiary">
                    Sources <span className="text-text-tertiary/60 ml-1">{sources.length}</span>
                  </h2>
                </div>
                <div className="space-y-0">
                  {visibleSources.map((src, idx) => {
                    const stanceLabel = src.stance && src.stance !== 'Neutral' ? src.stance : null
                    const stanceIdx = stanceLabel ? optionNames.findIndex((o) => o.toLowerCase() === stanceLabel.toLowerCase()) : -1
                    const stanceColor = stanceIdx >= 0 ? OPT_COLORS[stanceIdx % OPT_COLORS.length] : undefined
                    return (
                      <div key={`${src.headline}-${idx}`} className="flex items-start gap-3 py-2.5" style={{ borderBottom: idx < visibleSources.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                        <img src={src.favicon} alt="" className="h-4 w-4 rounded-sm mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          {src.url ? (
                            <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-medium hover:underline line-clamp-1 text-text">{src.headline}</a>
                          ) : (
                            <p className="text-[13px] font-medium line-clamp-1 text-text">{src.headline}</p>
                          )}
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-text-tertiary">{src.name}</span>
                            <span className="text-[11px] text-separator">&middot;</span>
                            <span className="text-[11px] text-text-tertiary">{src.timeAgo}</span>
                            {stanceLabel && (
                              <>
                                <span className="text-[11px] text-separator">&middot;</span>
                                <span className="text-[10px] font-semibold" style={{ color: stanceColor ?? 'var(--color-muted)' }}>
                                  {stanceLabel}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {sources.length > 5 && (
                  <button
                    onClick={() => setShowAllSources(!showAllSources)}
                    className="mt-3 text-[12px] font-medium text-accent hover:underline"
                  >
                    {showAllSources ? 'Show less' : `Show all ${sources.length} sources`}
                  </button>
                )}
              </div>
            )}

            {/* Voices / Public Discourse */}
            {voices.length > 0 && (() => {
              const platCounts: Record<string, number> = {}
              for (const v of voices) platCounts[v.platform] = (platCounts[v.platform] ?? 0) + 1

              const PLATFORM_META: Record<string, { label: string; color: string; icon: string }> = {
                x: { label: 'X (Twitter)', color: '#000000', icon: '𝕏' },
                reddit: { label: 'Reddit', color: '#FF4500', icon: 'r/' },
                linkedin: { label: 'LinkedIn', color: '#0A66C2', icon: 'in' },
                forum: { label: 'Forums', color: '#6B7280', icon: '💬' },
              }

              return (
                <div className="py-6 border-b border-border">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-[13px] font-semibold text-text-tertiary">
                      Public Discourse <span className="text-text-tertiary/60 ml-1">{voices.length}</span>
                    </h2>
                    <div className="flex items-center gap-3">
                      {Object.entries(platCounts).map(([plat, count]) => {
                        const meta = PLATFORM_META[plat]
                        if (!meta) return null
                        return (
                          <span key={plat} className="flex items-center gap-1 text-[11px] font-medium tabular-nums" style={{ color: meta.color }}>
                            <span className="text-[10px] font-bold">{meta.icon}</span> {count}
                          </span>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {voices.slice(0, 12).map((v, idx) => {
                      const stanceLabel = v.stance ?? v.side
                      const stanceIdx = optionNames.findIndex((o) => o.toLowerCase() === stanceLabel.toLowerCase())
                      const stanceColor = stanceIdx >= 0 ? OPT_COLORS[stanceIdx % OPT_COLORS.length] : undefined
                      const meta = PLATFORM_META[v.platform]

                      return (
                        <div
                          key={`${v.handle}-${idx}`}
                          className="rounded-lg border border-border p-3.5 hover:bg-card-hover/50 transition-colors"
                        >
                          <div className="flex gap-3">
                            <img src={v.avatar} alt="" className="h-8 w-8 rounded-full shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className="text-[13px] font-semibold text-text truncate">{v.name}</span>
                                <span className="text-[11px] text-text-tertiary truncate">{v.handle}</span>
                                {meta && (
                                  <span
                                    className="text-[10px] font-bold shrink-0 ml-0.5"
                                    style={{ color: meta.color }}
                                    title={meta.label}
                                  >
                                    {meta.icon}
                                  </span>
                                )}
                              </div>
                              {v.url ? (
                                <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-[13px] leading-[1.6] block text-text-secondary hover:text-text transition-colors line-clamp-3">
                                  {v.quote}
                                </a>
                              ) : (
                                <p className="text-[13px] leading-[1.6] text-text-secondary line-clamp-3">{v.quote}</p>
                              )}
                              {stanceLabel && (
                                <div className="mt-2">
                                  <span
                                    className="inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full"
                                    style={{
                                      color: stanceColor ?? 'var(--color-text-tertiary)',
                                      backgroundColor: stanceColor ? `${stanceColor}12` : 'var(--color-border)',
                                    }}
                                  >
                                    {stanceLabel.length > 28 ? stanceLabel.slice(0, 28) + '...' : stanceLabel}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}

            {/* Comments */}
            {(comments.length > 0 || hasVoted) && (
              <div className="py-6 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[13px] font-semibold text-text-tertiary">
                    Comments <span className="text-text-tertiary/60 ml-1">{comments.length}</span>
                  </h2>
                  {hasVoted && !showCommentBox && (
                    <button
                      onClick={() => setShowCommentBox(true)}
                      className="text-[12px] font-medium text-accent hover:underline cursor-pointer"
                    >
                      Add comment
                    </button>
                  )}
                </div>

                {hasVoted && showCommentBox && (
                  <div className="mb-4 pb-4 border-b border-border">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Share your take..."
                      maxLength={500}
                      className="w-full rounded-lg border border-border bg-transparent px-3 py-2.5 text-[13px] text-text placeholder:text-text-tertiary resize-none focus:outline-none focus:border-text-tertiary"
                      rows={3}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[11px] text-text-tertiary">{commentText.length}/500</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setShowCommentBox(false); setCommentText('') }}
                          className="text-[12px] text-text-tertiary hover:text-text transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleComment}
                          disabled={!commentText.trim() || isCommenting}
                          className="rounded-md bg-text px-3 py-1.5 text-[12px] font-medium text-bg transition-colors hover:opacity-80 disabled:opacity-40 cursor-pointer"
                        >
                          {isCommenting ? 'Posting...' : 'Post comment'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-0">
                  {comments.map((c, idx) => {
                    const stanceIdx = c.optionName ? optionNames.findIndex((o) => o === c.optionName) : -1
                    const stanceColor = stanceIdx >= 0 ? OPT_COLORS[stanceIdx % OPT_COLORS.length] : undefined
                    return (
                      <div
                        key={c.id}
                        className="py-3"
                        style={{ borderBottom: idx < comments.length - 1 ? '1px solid var(--color-border)' : 'none' }}
                      >
                        <div className="flex gap-3">
                          {c.userAvatar ? (
                            <img src={c.userAvatar} alt="" className="h-7 w-7 rounded-full shrink-0" />
                          ) : (
                            <div className="h-7 w-7 rounded-full shrink-0 bg-border flex items-center justify-center">
                              <span className="text-[11px] font-bold text-text-tertiary">
                                {c.userName.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-[12px] font-semibold text-text">{c.userName}</span>
                              {c.optionName && (
                                <span
                                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                  style={{
                                    color: stanceColor ?? 'var(--color-muted)',
                                    backgroundColor: stanceColor ? `${stanceColor}15` : 'var(--color-border)',
                                  }}
                                >
                                  {c.optionName.length > 30 ? c.optionName.slice(0, 30) + '...' : c.optionName}
                                </span>
                              )}
                              <span className="text-[11px] text-text-tertiary ml-auto shrink-0">{commentTimeAgo(c.createdAt)}</span>
                            </div>
                            <p className="text-[13px] leading-relaxed text-text-secondary">{c.content}</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {comments.length === 0 && hasVoted && !showCommentBox && (
                  <p className="text-[13px] text-text-tertiary">No comments yet. Be the first to share your take.</p>
                )}
              </div>
            )}

            {/* Audio Sentiment */}
            {(hasAudio || isPro) && (
              <div className="py-6 border-b border-border">
                <AudioSentiment pollId={poll.id} isPro={isPro} />
              </div>
            )}

            {/* Related */}
            {relatedPolls.length > 0 && (
              <div className="py-6">
                <h2 className="text-[13px] font-semibold text-text-tertiary mb-4">Related</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {relatedPolls.map((rp) => {
                    const rOpts = relatedOptions[rp.id] ?? []
                    const rTotal = rOpts.reduce((s, o) => s + o.post_count, 0)
                    const rLead = rOpts[0]
                    return (
                      <Link key={rp.id} href={`/poll/${rp.id}`}>
                        <div className="rounded-lg p-4 transition-colors border border-border hover:bg-card-hover">
                          <span className="text-[10px] font-medium uppercase tracking-wide text-text-tertiary">{rp.category}</span>
                          <h4 className="text-[13px] font-semibold leading-snug line-clamp-2 mt-1 text-text">{rp.topic}</h4>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-[11px] tabular-nums text-text-tertiary">{formatNumber(rTotal)} vol</span>
                            {rLead && <span className="text-[14px] font-bold tabular-nums text-text">{rLead.percentage}%</span>}
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="w-full lg:w-[280px] lg:shrink-0">
            <div className="sticky top-20 space-y-4 pb-8">
              {/* Vote card */}
              <div className="rounded-xl border border-border p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[12px] font-semibold text-text-tertiary">
                    {hasVoted ? 'Your Vote' : 'Cast Your Vote'}
                  </h3>
                  <div className="flex items-center gap-2">
                    {voteTotal > 0 && (
                      <span className="text-[11px] tabular-nums text-text-tertiary">{formatNumber(voteTotal)} votes</span>
                    )}
                    {geoFlag && <span className="text-base" title="Your region">{geoFlag}</span>}
                  </div>
                </div>
                <div className="space-y-2">
                  {options.map((opt, i) => {
                    const color = OPT_COLORS[i % OPT_COLORS.length]!
                    const isSelected = selectedOption === opt.name
                    const voteCount = voteCounts[opt.name] ?? 0
                    const votePct = voteTotal > 0 ? Math.round((voteCount / voteTotal) * 100) : 0
                    return (
                      <button
                        key={opt.name}
                        onClick={() => { if (!hasVoted) setSelectedOption(opt.name) }}
                        disabled={hasVoted}
                        className={cn(
                          'w-full rounded-lg px-3.5 py-2.5 text-left transition-all border relative overflow-hidden',
                          hasVoted ? 'cursor-default' : 'cursor-pointer',
                        )}
                        style={{
                          borderColor: isSelected ? color : 'var(--color-border)',
                          borderWidth: isSelected ? 2 : 1,
                          backgroundColor: isSelected ? `${color}08` : 'transparent',
                        }}
                      >
                        {hasVoted && (
                          <motion.div
                            className="absolute inset-0 opacity-10 rounded-lg"
                            style={{ backgroundColor: color }}
                            initial={{ width: 0 }}
                            animate={{ width: `${votePct}%` }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                          />
                        )}
                        <div className="relative flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                            <span className="text-[13px] font-medium text-text">{opt.name}</span>
                          </div>
                          <span className="text-[13px] font-bold tabular-nums text-text">
                            {hasVoted ? `${votePct}%` : `${opt.percentage}%`}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <AnimatePresence>
                  {selectedOption && !hasVoted && (
                    <motion.button
                      onClick={handleVote}
                      disabled={isVoting}
                      className="mt-3 w-full rounded-lg py-2.5 text-[13px] font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      style={{ backgroundColor: OPT_COLORS[0] }}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                    >
                      {isVoting ? 'Voting...' : isSignedIn ? 'Submit Vote' : 'Sign in to vote'}
                    </motion.button>
                  )}
                </AnimatePresence>
                <AnimatePresence>
                  {showCommentBox && hasVoted && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 pt-3 border-t border-border">
                        <textarea
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add a comment..."
                          maxLength={500}
                          className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-[13px] text-text placeholder:text-text-tertiary resize-none focus:outline-none focus:border-text-tertiary"
                          rows={2}
                        />
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[11px] text-text-tertiary">{commentText.length}/500</span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setShowCommentBox(false)}
                              className="text-[12px] text-text-tertiary hover:text-text transition-colors cursor-pointer"
                            >
                              Skip
                            </button>
                            <button
                              onClick={handleComment}
                              disabled={!commentText.trim() || isCommenting}
                              className="rounded-md bg-text px-3 py-1 text-[12px] font-medium text-bg transition-colors hover:opacity-80 disabled:opacity-40 cursor-pointer"
                            >
                              {isCommenting ? 'Posting...' : 'Post'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Stats */}
              <div className="rounded-xl border border-border p-5">
                <div className="space-y-2.5">
                  {[
                    { label: 'Votes', value: formatNumber(voteTotal) },
                    { label: 'Analysis Vol.', value: formatNumber(totalAnalysisPosts) },
                    { label: 'Leading', value: leading?.name ?? '—' },
                    { label: 'Active', value: timeSince },
                    { label: 'Sources', value: String(sources.length) },
                    { label: 'Voices', value: String(voices.length) },
                    { label: 'Comments', value: String(comments.length) },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between">
                      <span className="text-[12px] text-text-tertiary">{row.label}</span>
                      <span className="text-[12px] font-semibold tabular-nums text-text">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Market Odds */}
              {marketOdds.length > 0 && (
                <div className="rounded-xl border border-border p-5">
                  <h3 className="text-[12px] font-semibold text-text-tertiary mb-3">Market Odds</h3>
                  <div className="space-y-3">
                    {marketOdds.slice(0, 3).map((m, i) => {
                      const sautPct = leading?.percentage ?? 50
                      const delta = sautPct - m.yesPrice
                      return (
                        <a key={i} href={m.url} target="_blank" rel="noopener noreferrer" className="block group">
                          <div className="text-[11px] font-medium text-text-secondary line-clamp-1 group-hover:underline">{m.title}</div>
                          <div className="flex items-center justify-between mt-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold tabular-nums" style={{ color: OPT_COLORS[0] }}>
                                SAUT {sautPct}%
                              </span>
                              <span className="text-[11px] text-text-tertiary">vs</span>
                              <span className="text-[11px] font-bold tabular-nums text-text-secondary">
                                {m.platform} {m.yesPrice}%
                              </span>
                            </div>
                            <span className={cn('text-[10px] font-bold tabular-nums', delta > 0 ? 'text-green-500' : delta < 0 ? 'text-red-500' : 'text-text-tertiary')}>
                              {delta > 0 ? '+' : ''}{delta}
                            </span>
                          </div>
                        </a>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Country Context */}
              {countries.length > 0 && (
                <div className="rounded-xl border border-border p-5">
                  <h3 className="text-[12px] font-semibold text-text-tertiary mb-3">Countries Involved</h3>
                  <div className="flex flex-wrap gap-2">
                    {countries.map((c) => (
                      <span key={c.cca2} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1">
                        <span className="text-base">{c.flag}</span>
                        <span className="text-[12px] font-medium text-text">{c.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Explore category */}
              <Link
                href={`/?category=${poll.category}`}
                className="block rounded-xl border border-border p-4 hover:bg-card-hover transition-colors"
              >
                <span className="text-[12px] font-medium text-text-tertiary">Explore {poll.category}</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
