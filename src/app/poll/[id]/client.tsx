'use client'

import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { PollChart } from '@/components/poll/PollChart'
import { PollVoteCard } from '@/components/poll/PollVoteCard'
import { PollRelated } from '@/components/poll/PollRelated'
import { Share2, Link2, ImageDown, Bookmark, ArrowLeft } from 'lucide-react'
import { SiX } from 'react-icons/si'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube, FaTelegram } from 'react-icons/fa'

const PollVoices = dynamic(() => import('@/components/poll/PollVoices').then(m => m.PollVoices))
const PollTimeline = dynamic(() => import('@/components/poll/PollTimeline').then(m => m.PollTimeline))
const PollSources = dynamic(() => import('@/components/poll/PollSources').then(m => m.PollSources))
const PollInsights = dynamic(() => import('@/components/poll/PollInsights').then(m => m.PollInsights))

/* ─── Types ─── */

interface TimelineEvent { date: string; label: string; url?: string; impact: string | null; type: 'source' | 'spike' | 'recent' | 'historical' }
interface CommentData { id: number; userName: string; userAvatar: string | null; content: string; optionName: string | null; likes: number; createdAt: string }

interface Props {
  poll: Poll; result: PollResult; trends: PollTrend[]; sources: SeedSource[]; voices: SeedVoice[]
  relatedPolls: Poll[]; relatedOptions: Record<string, PollOption[]>
  countries?: { name: string; flag: string; cca2: string }[]; events?: TimelineEvent[]
  pollBio?: string
  userVote?: string | null; voteCounts?: Record<string, number>; voteTotal?: number
  isSignedIn?: boolean; comments?: CommentData[]
}

/* ─── Helpers ─── */

const PLAT_ICONS: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  x: { icon: FaXTwitter, color: '' },
  reddit: { icon: FaRedditAlien, color: '#FF4500' },
  youtube: { icon: FaYoutube, color: '#FF0000' },
  telegram: { icon: FaTelegram, color: '#229ED9' },
}

function relativeTime(d: string): string {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m === 1) return '1 minute ago'
  if (m < 60) return `${m} minutes ago`
  const h = Math.floor(m / 60)
  if (h === 1) return '1 hour ago'
  if (h < 24) return `${h} hours ago`
  const dy = Math.floor(h / 24)
  if (dy === 1) return 'yesterday'
  if (dy < 7) return `${dy} days ago`
  const w = Math.floor(dy / 7)
  if (w === 1) return '1 week ago'
  if (w < 5) return `${w} weeks ago`
  const mo = Math.floor(dy / 30)
  if (mo === 1) return '1 month ago'
  if (mo < 12) return `${mo} months ago`
  const y = Math.floor(dy / 365)
  return y === 1 ? '1 year ago' : `${y} years ago`
}

function useCountUp(target: number, dur = 800): number {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (target === 0) { setVal(0); return }
    setVal(0)
    let start: number | null = null
    let raf: number
    const step = (ts: number) => {
      if (!start) start = ts
      const p = Math.min((ts - start) / dur, 1)
      setVal(Math.round((1 - Math.pow(1 - p, 3)) * target))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, dur])
  return val
}

function getVoteFingerprint(): string {
  const signals = [
    screen.width,
    screen.height,
    screen.colorDepth,
    navigator.hardwareConcurrency,
    navigator.language,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.maxTouchPoints,
    navigator.platform,
  ].join('|')
  let hash = 0
  for (let i = 0; i < signals.length; i++) {
    hash = ((hash << 5) - hash + signals.charCodeAt(i)) | 0
  }
  return Math.abs(hash).toString(36)
}

/* ─── Tab definitions ─── */

type TabId = 'overview' | 'insights' | 'voices' | 'discussion' | 'timeline' | 'sources'
const TAB_LABELS: Record<TabId, string> = {
  overview: 'Overview', insights: 'Insights', voices: 'Voices',
  discussion: 'Discussion', timeline: 'Timeline', sources: 'Sources',
}

/* ─── Main Component ─── */

export function PollDetailClient({
  poll, result, trends, sources, voices, relatedPolls, relatedOptions,
  countries = [], events = [], pollBio = '',
  userVote: initialUserVote = null, voteCounts: initialVoteCounts = {}, voteTotal: initialVoteTotal = 0,
  isSignedIn = false, comments: initialComments = [],
}: Props) {
  const router = useRouter()

  const [selectedOption, setSelectedOption] = useState<string | null>(initialUserVote)
  const [hasVoted, setHasVoted] = useState(!!initialUserVote)
  const [voteCounts, setVoteCounts] = useState(initialVoteCounts)
  const [voteTotal, setVoteTotal] = useState(initialVoteTotal)
  const [isVoting, setIsVoting] = useState(false)
  const [voteError, setVoteError] = useState<string | null>(null)

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('saut_votes') || '{}')
      if (stored[poll.id] && !hasVoted) {
        setSelectedOption(stored[poll.id])
        setHasVoted(true)
      }
    } catch { /* ignore */ }
  }, [poll.id, hasVoted])

  const [showShare, setShowShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [heroVisible, setHeroVisible] = useState(true)

  const [commentText, setCommentText] = useState('')
  const [isCommenting, setIsCommenting] = useState(false)
  const [comments, setComments] = useState<CommentData[]>(initialComments)
  const [commentSort, setCommentSort] = useState<'top' | 'recent'>('recent')

  const heroRef = useRef<HTMLDivElement>(null)

  const { options } = result
  const optionNames = options.map(o => o.name)
  const leading = options[0]
  const animatedPct = useCountUp(leading?.percentage ?? 0)

  const latestVoiceTime = useMemo(() => {
    const d = voices.filter(v => v.postedAt).map(v => new Date(v.postedAt!).getTime())
    return d.length ? new Date(Math.max(...d)).toISOString() : null
  }, [voices])
  const isDynamic = !!latestVoiceTime && (Date.now() - new Date(latestVoiceTime).getTime()) < 86_400_000
  const updatedAgo = relativeTime(latestVoiceTime ?? poll.updated_at ?? poll.created_at)

  const platCounts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const v of voices) c[v.platform] = (c[v.platform] ?? 0) + 1
    return c
  }, [voices])

  const qualifiedRelated = useMemo(() =>
    relatedPolls.filter(rp => (relatedOptions[rp.id] ?? []).reduce((s, o) => s + o.post_count, 0) >= 10).slice(0, 3),
  [relatedPolls, relatedOptions])

  const realEvents = useMemo(() => events.filter(e => e.label !== 'Poll created'), [events])

  const sortedComments = useMemo(() => {
    const arr = [...comments]
    if (commentSort === 'top') arr.sort((a, b) => b.likes - a.likes)
    else arr.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return arr
  }, [comments, commentSort])

  const availableTabs = useMemo<TabId[]>(() => {
    const tabs: TabId[] = ['overview']
    if (trends.length > 0) tabs.push('insights')
    if (voices.length > 0) tabs.push('voices')
    tabs.push('discussion')
    if (realEvents.length > 0) tabs.push('timeline')
    if (sources.length > 0) tabs.push('sources')
    return tabs
  }, [trends.length, voices.length, realEvents.length, sources.length])

  const pollUrl = typeof window !== 'undefined' ? window.location.href : `https://www.saut.app/poll/${poll.id}`
  const shareText = hasVoted && selectedOption
    ? `I voted "${selectedOption}" on: ${poll.topic} \u2014 ${leading?.percentage ?? 0}% of discourse agrees.`
    : `${poll.topic} \u2014 ${leading?.percentage ?? 0}% say "${leading?.name ?? ''}". What do you think?`

  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e) setHeroVisible(e.isIntersecting) }, { threshold: 0 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const handleVote = useCallback(async () => {
    if (!selectedOption || isVoting) return
    setIsVoting(true); setVoteError(null)
    const fp = getVoteFingerprint()
    if (!isSignedIn) {
      const l = JSON.parse(localStorage.getItem('saut_votes') || '{}')
      if (l[poll.id]) { setVoteError('You already voted.'); setIsVoting(false); return }
      l[poll.id] = selectedOption; localStorage.setItem('saut_votes', JSON.stringify(l))
    }
    try {
      const r = await fetch('/api/polls/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId: poll.id, optionName: selectedOption, fingerprint: fp }) })
      const d = await r.json()
      if (d.success) { setHasVoted(true); setVoteCounts(d.counts); setVoteTotal(d.total); setShowShare(true) }
      else { setVoteError(d.error || 'Failed.'); if (d.duplicate) setHasVoted(true) }
    } catch {
      if (!isSignedIn) { setHasVoted(true); setShowShare(true) }
      else setVoteError('Network error.')
    } finally { setIsVoting(false) }
  }, [selectedOption, isVoting, isSignedIn, poll.id])

  const handleComment = useCallback(async () => {
    if (!commentText.trim() || isCommenting || !isSignedIn) return
    setIsCommenting(true)
    try {
      const r = await fetch('/api/polls/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId: poll.id, content: commentText.trim(), optionName: selectedOption }) })
      const d = await r.json()
      if (d.success && d.comment) {
        setComments(p => [{ id: d.comment.id, userName: d.comment.user_name, userAvatar: d.comment.user_avatar, content: d.comment.content, optionName: d.comment.option_name, likes: 0, createdAt: d.comment.created_at }, ...p])
        setCommentText('')
      }
    } catch { /* noop */ } finally { setIsCommenting(false) }
  }, [commentText, isCommenting, isSignedIn, poll.id, selectedOption])

  const voteCardProps = {
    options, countries, selectedOption, hasVoted, voteCounts, voteTotal,
    isVoting, voteError, isSignedIn,
    onSelect: setSelectedOption,
    onVote: handleVote,
  }

  return (
    <div className="bg-bg min-h-screen">

      {/* ═══ STICKY HEADER ═══ */}
      <div
        className="fixed top-0 left-0 right-0 z-40 bg-bg border-b border-border transition-all duration-200"
        style={{ opacity: heroVisible ? 0 : 1, pointerEvents: heroVisible ? 'none' : 'auto', transform: heroVisible ? 'translateY(-4px)' : 'translateY(0)' }}
      >
        <div className="mx-auto max-w-6xl px-4 lg:px-6 h-[52px] flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => router.back()} className="text-text-tertiary hover:text-text transition-colors cursor-pointer shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-border" />
            <p className="text-sm font-medium text-text truncate max-w-[240px] sm:max-w-[400px] lg:max-w-[500px]">{poll.topic}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-semibold tabular-nums text-text">{leading?.percentage ?? 0}%</span>
            {leading && leading.delta_24h !== 0 && (
              <span className={`text-xs font-medium ${leading.delta_24h > 0 ? 'text-saut-supportive' : 'text-saut-critical'}`}>
                {leading.delta_24h > 0 ? '\u25B2' : '\u25BC'}{Math.abs(leading.delta_24h).toFixed(1)}
              </span>
            )}
            <button onClick={() => setShowShare(true)} className="p-2 rounded-lg hover:bg-bg-tertiary transition-colors cursor-pointer">
              <Share2 className="w-4 h-4 text-text-tertiary" />
            </button>
            <button className="p-2 rounded-lg hover:bg-bg-tertiary transition-colors cursor-pointer">
              <Bookmark className="w-4 h-4 text-text-tertiary" />
            </button>
          </div>
        </div>
      </div>

      {/* ═══ HERO ═══ */}
      <div ref={heroRef} className="mx-auto max-w-6xl px-4 lg:px-6 pt-4">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-1.5 text-sm text-text-tertiary">
            <button onClick={() => router.back()} className="hover:text-text transition-colors cursor-pointer">&larr; Back</button>
            <span>&middot;</span>
            <span>{poll.category}</span>
            {isDynamic && (
              <>
                <span>&middot;</span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-text" />
                  <span className="text-xs">Dynamic</span>
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-bg-tertiary transition-colors cursor-pointer">
              <Bookmark className="w-4 h-4 text-text-tertiary" />
            </button>
            <button onClick={() => setShowShare(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm text-text-tertiary hover:text-text hover:border-text-faint transition-colors cursor-pointer">
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>
        </div>

        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight text-text max-w-2xl tracking-tight">{poll.topic}</h1>

        <div className="mt-5 mb-2">
          <span className="text-6xl md:text-7xl font-bold tabular-nums leading-none text-text">{animatedPct}%</span>
        </div>
        <p className="text-lg text-text-secondary mb-2">&ldquo;{leading?.name ?? ''}&rdquo;</p>

        <div className="flex flex-wrap items-center gap-2 text-sm text-text-tertiary mb-6">
          {leading && leading.delta_24h !== 0 && (
            <span className={leading.delta_24h > 0 ? 'text-saut-supportive' : 'text-saut-critical'}>
              {leading.delta_24h > 0 ? '\u25B2' : '\u25BC'} {Math.abs(leading.delta_24h).toFixed(1)}
            </span>
          )}
          <span>{voices.length} voices</span>
          <span className="text-text-faint">&middot;</span>
          <span>Updated {updatedAgo}</span>
        </div>

        <div className="flex items-center gap-6 mb-6 md:hidden">
          {[
            { l: 'Voices', v: voices.length > 0 ? `${voices.length}` : null },
            { l: 'Platforms', v: Object.keys(platCounts).length > 0 ? `${Object.keys(platCounts).length}` : null },
            { l: 'Sources', v: sources.length > 0 ? `${sources.length}` : null },
            { l: 'Updated', v: updatedAgo },
          ].filter(s => s.v).map(s => (
            <div key={s.l}>
              <div className="text-xs text-text-tertiary">{s.l}</div>
              <div className="text-sm font-medium text-text">{s.v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══ MAIN LAYOUT ═══ */}
      <div className="mx-auto max-w-6xl px-4 lg:px-6 pb-16">
        <div className="lg:flex lg:gap-8">

          <main className="flex-1 min-w-0">

            {/* TAB NAV */}
            <div
              className="sticky z-30 bg-bg border-b border-border -mx-4 px-4 lg:mx-0 lg:px-0"
              style={{ top: heroVisible ? 0 : 52, transition: 'top 200ms ease-out' }}
            >
              <nav className="flex overflow-x-auto scrollbar-none" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
                {availableTabs.map(id => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`relative text-sm font-medium px-4 lg:px-5 py-3 whitespace-nowrap transition-colors cursor-pointer ${activeTab === id ? 'text-text' : 'text-text-tertiary hover:text-text-secondary'}`}
                  >
                    {TAB_LABELS[id]}
                    {activeTab === id && (
                      <motion.div
                        layoutId="poll-tab-underline"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-text"
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </button>
                ))}
              </nav>
            </div>

            {/* ═══ TAB CONTENT ═══ */}
            <div className="pt-8 min-h-[400px]">

              {activeTab === 'overview' && (
                <>
                  {options.length > 0 && (
                    <div className="mb-10">
                      <PollChart trends={trends} optionNames={optionNames} height={320} />
                    </div>
                  )}
                  {pollBio && (
                    <div className="mb-10">
                      <h3 className="text-base font-semibold text-text mb-3">Context</h3>
                      <p className="text-sm md:text-base text-text-secondary leading-relaxed max-w-prose">{pollBio}</p>
                    </div>
                  )}
                  {poll.community_summary && !pollBio && (
                    <div className="mb-10 bg-bg-secondary rounded-lg p-4">
                      <p className="text-sm text-text-secondary leading-relaxed">{poll.community_summary}</p>
                    </div>
                  )}
                  {qualifiedRelated.length > 0 && (
                    <div className="mb-10">
                      <h3 className="text-base font-semibold text-text mb-4">Related Polls</h3>
                      <PollRelated polls={qualifiedRelated} relatedOptions={relatedOptions} />
                    </div>
                  )}
                </>
              )}

              {activeTab === 'insights' && (
                <PollInsights
                  trends={trends}
                  options={options}
                  optionNames={optionNames}
                  voices={voices}
                  sources={sources}
                  platCounts={platCounts}
                />
              )}

              {activeTab === 'voices' && (
                <>
                  <h3 className="text-lg font-semibold text-text mb-1">The Discourse</h3>
                  <p className="text-sm text-text-tertiary mb-6">What people are actually saying across platforms</p>
                  <PollVoices voices={voices} />
                </>
              )}

              {activeTab === 'discussion' && (
                <div>
                  <h3 className="text-lg font-semibold text-text mb-1">Discussion</h3>
                  <p className="text-sm text-text-tertiary mb-6">Join the conversation</p>

                  <div className="mb-6">
                    <textarea
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                      placeholder={isSignedIn ? 'Share your take on this poll...' : 'Sign in to join the discussion'}
                      maxLength={500}
                      disabled={!isSignedIn}
                      className="w-full p-4 rounded-xl border border-border bg-bg-secondary text-sm text-text placeholder:text-text-tertiary resize-none outline-none focus:border-text-faint transition-colors"
                      rows={3}
                    />
                    {commentText.trim() && (
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-text-tertiary">{commentText.length}/500</span>
                        <button onClick={handleComment} disabled={isCommenting}
                          className="text-sm font-semibold px-4 py-2 rounded-lg text-white cursor-pointer disabled:opacity-50"
                          style={{ backgroundColor: '#242627' }}
                        >{isCommenting ? 'Posting\u2026' : 'Post'}</button>
                      </div>
                    )}
                  </div>

                  {comments.length > 0 && (
                    <>
                      <div className="flex items-center gap-1 mb-4">
                        {(['recent', 'top'] as const).map(s => (
                          <button key={s} onClick={() => setCommentSort(s)}
                            className={`text-sm px-2.5 py-1 rounded-md transition-colors cursor-pointer ${commentSort === s ? 'bg-bg-tertiary text-text font-medium' : 'text-text-tertiary hover:text-text'}`}
                          >{s === 'top' ? 'Top' : 'Recent'}</button>
                        ))}
                        <span className="text-xs text-text-tertiary ml-auto">{comments.length} comment{comments.length !== 1 ? 's' : ''}</span>
                      </div>

                      <div className="space-y-3">
                        {sortedComments.map(c => (
                          <div key={c.id} className="rounded-lg border border-border-subtle p-4 hover:border-text-faint transition-colors">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-7 h-7 rounded-full bg-bg-tertiary flex items-center justify-center text-xs font-semibold text-text-secondary shrink-0">
                                {c.userName.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-sm font-semibold text-text">{c.userName}</span>
                              {c.optionName && (
                                <span className="text-xs px-1.5 py-0.5 rounded bg-bg-tertiary text-text-tertiary">voted &ldquo;{c.optionName.length > 30 ? c.optionName.slice(0, 30) + '\u2026' : c.optionName}&rdquo;</span>
                              )}
                              <span className="text-xs text-text-tertiary ml-auto shrink-0">{relativeTime(c.createdAt)}</span>
                            </div>
                            <p className="text-sm text-text leading-relaxed">{c.content}</p>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {comments.length === 0 && (
                    <div className="text-center py-12">
                      <p className="text-sm text-text-tertiary">No comments yet. {isSignedIn ? 'Be the first to share your take.' : 'Sign in to start the discussion.'}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'timeline' && (
                <>
                  <h3 className="text-base font-semibold text-text mb-4">Timeline</h3>
                  <PollTimeline events={realEvents} />
                </>
              )}

              {activeTab === 'sources' && (
                <>
                  <h3 className="text-base font-semibold text-text mb-1">Sources</h3>
                  <p className="text-sm text-text-tertiary mb-4">News coverage driving this conversation</p>
                  <PollSources sources={sources} />
                </>
              )}
            </div>

            {/* Mobile-only vote card */}
            <div id="mobile-vote" className="lg:hidden pt-8 pb-4 border-t border-border mt-8">
              <PollVoteCard {...voteCardProps} />
            </div>
          </main>

          {/* ═══ SIDEBAR ═══ */}
          <aside className="hidden lg:block lg:w-[340px] lg:flex-shrink-0">
            <div
              className="sticky space-y-4 pb-8"
              style={{ top: heroVisible ? 24 : 68 }}
            >
              <PollVoteCard {...voteCardProps} />

              <div className="bg-bg-secondary border border-border rounded-xl p-5">
                {[
                  { label: 'Voices', value: voices.length > 0 ? `${voices.length}` : null, icons: null },
                  { label: 'Platforms', value: null, icons: Object.keys(platCounts).length > 0 ? Object.keys(platCounts) : null },
                  { label: 'Sources', value: sources.length > 0 ? `${sources.length}` : null, icons: null },
                  { label: 'Updated', value: updatedAgo, icons: null },
                ].filter(r => r.value || r.icons).map((row, i) => (
                  <div key={row.label} className={`flex items-center justify-between py-2.5 ${i > 0 ? 'border-t border-border-subtle' : ''}`}>
                    <span className="text-sm text-text-tertiary">{row.label}</span>
                    {row.icons ? (
                      <div className="flex items-center gap-2">
                        {row.icons.map(p => {
                          const meta = PLAT_ICONS[p]
                          if (!meta) return <span key={p} className="text-xs text-text-secondary capitalize">{p}</span>
                          const Icon = meta.icon
                          return <span key={p} style={meta.color ? { color: meta.color } : undefined}><Icon className="w-4 h-4" /></span>
                        })}
                      </div>
                    ) : (
                      <span className="text-sm font-medium text-text">{row.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* ═══ SHARE SHEET ═══ */}
      <AnimatePresence>
        {showShare && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowShare(false)} className="fixed inset-0 bg-black/50 z-[100]" />
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-[101] bg-bg border-t border-border rounded-t-2xl lg:bottom-auto lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-[420px] lg:rounded-2xl lg:border"
            >
              <div className="flex justify-center pt-3 pb-1 lg:hidden"><div className="w-10 h-1 rounded-full bg-bg-tertiary" /></div>
              <div className="px-6 pt-3 pb-4">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">{poll.category}</p>
                <p className="text-base font-medium text-text mt-1 leading-snug">{poll.topic}</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-semibold text-text">{leading?.percentage ?? 0}%</span>
                  <span className="text-sm text-text-tertiary">&ldquo;{leading?.name}&rdquo;</span>
                </div>
                {hasVoted && selectedOption && <p className="text-xs text-text-secondary mt-1">You voted: &ldquo;{selectedOption}&rdquo;</p>}
              </div>
              <div className="border-t border-border" />
              <div className="px-6 py-5">
                <p className="text-sm text-text-tertiary text-center mb-5">Share</p>
                <div className="flex justify-between max-w-xs mx-auto">
                  {[
                    { l: copied ? 'Copied!' : 'Link', i: <Link2 className="w-5 h-5" />, fn: () => { navigator.clipboard.writeText(pollUrl); setCopied(true); setTimeout(() => setCopied(false), 2000) } },
                    { l: 'Image', i: <ImageDown className="w-5 h-5" />, fn: () => window.open(`/api/og/${poll.id}`, '_blank') },
                    { l: 'WhatsApp', i: <FaWhatsapp className="w-5 h-5" />, fn: () => window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + pollUrl)}`, '_blank') },
                    { l: 'Stories', i: <FaInstagram className="w-5 h-5" />, fn: () => { if (navigator.share) navigator.share({ title: poll.topic, url: pollUrl }); else window.open(`/api/og/${poll.id}`, '_blank') } },
                    { l: 'X', i: <SiX className="w-[18px] h-[18px]" />, fn: () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(pollUrl)}`, '_blank') },
                  ].map(btn => (
                    <button key={btn.l} onClick={btn.fn} className="flex flex-col items-center gap-2 group cursor-pointer">
                      <div className="w-12 h-12 rounded-2xl bg-bg-tertiary/50 hover:bg-bg-tertiary flex items-center justify-center text-text transition-colors">{btn.i}</div>
                      <span className="text-[11px] text-text-tertiary">{btn.l}</span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ═══ STICKY MOBILE VOTE CTA ═══ */}
      <AnimatePresence>
        {!heroVisible && !hasVoted && (
          <motion.div
            initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
            className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-bg border-t border-border px-4 py-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-text" />
              <span className="text-sm text-text tabular-nums">{leading?.percentage ?? 0}% leading</span>
            </div>
            <button
              onClick={() => document.getElementById('mobile-vote')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: '#242627' }}
            >Vote Now</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
