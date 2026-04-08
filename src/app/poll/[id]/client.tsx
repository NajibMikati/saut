'use client'

import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { isRTL } from '@/lib/utils'
import { PollChart, CHART_COLORS } from '@/components/poll/PollChart'
import { PollVoteCard } from '@/components/poll/PollVoteCard'
import { PollVoices } from '@/components/poll/PollVoices'
import { PollTimeline } from '@/components/poll/PollTimeline'
import { PollSources } from '@/components/poll/PollSources'
import { PollRelated } from '@/components/poll/PollRelated'
import { Share2, Link2, ImageDown, Bookmark, ArrowLeft } from 'lucide-react'
import { SiX } from 'react-icons/si'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube, FaTelegram } from 'react-icons/fa'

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
  const ran = useRef(false)
  useEffect(() => {
    if (target === 0 || ran.current) return
    ran.current = true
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

/* ─── Tab definitions ─── */

type TabId = 'overview' | 'chart' | 'voices' | 'timeline' | 'sources'
const TAB_LABELS: Record<TabId, string> = { overview: 'Overview', chart: 'Chart', voices: 'Voices', timeline: 'Timeline', sources: 'Sources' }

/* ─── Main Component ─── */

export function PollDetailClient({
  poll, result, trends, sources, voices, relatedPolls, relatedOptions,
  countries = [], events = [], pollBio = '',
  userVote: initialUserVote = null, voteCounts: initialVoteCounts = {}, voteTotal: initialVoteTotal = 0,
  isSignedIn = false, comments: initialComments = [],
}: Props) {
  const router = useRouter()

  // Vote state
  const [selectedOption, setSelectedOption] = useState<string | null>(initialUserVote)
  const [hasVoted, setHasVoted] = useState(!!initialUserVote)
  const [voteCounts, setVoteCounts] = useState(initialVoteCounts)
  const [voteTotal, setVoteTotal] = useState(initialVoteTotal)
  const [isVoting, setIsVoting] = useState(false)
  const [voteError, setVoteError] = useState<string | null>(null)

  // UI state
  const [showShare, setShowShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [heroVisible, setHeroVisible] = useState(true)

  // Comments
  const [commentText, setCommentText] = useState('')
  const [isCommenting, setIsCommenting] = useState(false)
  const [comments, setComments] = useState<CommentData[]>(initialComments)

  // Refs
  const heroRef = useRef<HTMLDivElement>(null)

  // Derived data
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

  const availableTabs = useMemo<TabId[]>(() => {
    const tabs: TabId[] = ['overview']
    if (trends.length > 0) tabs.push('chart')
    if (voices.length > 0) tabs.push('voices')
    if (realEvents.length > 0) tabs.push('timeline')
    if (sources.length > 0) tabs.push('sources')
    return tabs
  }, [trends.length, voices.length, realEvents.length, sources.length])

  const pollUrl = typeof window !== 'undefined' ? window.location.href : `https://www.saut.app/poll/${poll.id}`
  const shareText = hasVoted && selectedOption
    ? `I voted "${selectedOption}" on: ${poll.topic} \u2014 ${leading?.percentage ?? 0}% of discourse agrees.`
    : `${poll.topic} \u2014 ${leading?.percentage ?? 0}% say "${leading?.name ?? ''}". What do you think?`

  /* ─── Observers ─── */

  // Sticky header: hide when hero visible
  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e) setHeroVisible(e.isIntersecting) }, { threshold: 0 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // Scroll-based tab tracking
  useEffect(() => {
    const handler = () => {
      const offset = 160
      for (const id of [...availableTabs].reverse()) {
        const el = document.getElementById(`section-${id}`)
        if (el && el.getBoundingClientRect().top <= offset) {
          setActiveTab(id)
          return
        }
      }
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [availableTabs])

  const scrollToSection = useCallback((id: TabId) => {
    const el = document.getElementById(`section-${id}`)
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 108
      window.scrollTo({ top, behavior: 'smooth' })
    }
    setActiveTab(id)
  }, [])

  /* ─── Handlers ─── */

  const handleVote = useCallback(async () => {
    if (!selectedOption || isVoting) return
    setIsVoting(true); setVoteError(null)
    if (!isSignedIn) {
      const l = JSON.parse(localStorage.getItem('saut_votes') || '{}')
      if (l[poll.id]) { setVoteError('You already voted.'); setIsVoting(false); return }
      l[poll.id] = selectedOption; localStorage.setItem('saut_votes', JSON.stringify(l))
    }
    try {
      const r = await fetch('/api/polls/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId: poll.id, optionName: selectedOption }) })
      const d = await r.json()
      if (d.success) { setHasVoted(true); setVoteCounts(d.counts); setVoteTotal(d.total); setShowShare(true) }
      else setVoteError(d.error || 'Failed.')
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

  /* ─── Shared vote card props ─── */

  const voteCardProps = {
    options, countries, selectedOption, hasVoted, voteCounts, voteTotal,
    isVoting, voteError, isSignedIn,
    onSelect: setSelectedOption,
    onVote: handleVote,
  }

  /* ─── Render ─── */

  return (
    <div className="bg-bg min-h-screen">

      {/* ═══════════════════ STICKY HEADER BAR ═══════════════════ */}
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
            <span className="text-sm font-semibold tabular-nums" style={{ color: CHART_COLORS[0] }}>{leading?.percentage ?? 0}%</span>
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

      {/* ═══════════════════ HERO SECTION ═══════════════════ */}
      <div ref={heroRef} className="mx-auto max-w-6xl px-4 lg:px-6 pt-4">
        {/* Breadcrumb row */}
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-1.5 text-sm text-text-tertiary">
            <button onClick={() => router.back()} className="hover:text-text transition-colors cursor-pointer">&larr; Back</button>
            <span>&middot;</span>
            <span>{poll.category}</span>
            {isDynamic && (
              <>
                <span>&middot;</span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--saut-accent, #22c55e)' }} />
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

        {/* Title */}
        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight text-text max-w-2xl tracking-tight">{poll.topic}</h1>

        {/* Big percentage */}
        <div className="mt-5 mb-2">
          <span className="text-6xl md:text-7xl font-bold tabular-nums leading-none" style={{ color: CHART_COLORS[0] }}>{animatedPct}%</span>
        </div>
        <p className="text-lg text-text-secondary mb-2">&ldquo;{leading?.name ?? ''}&rdquo;</p>

        {/* Meta row */}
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

        {/* Mobile stats row */}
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

      {/* ═══════════════════ MAIN LAYOUT ═══════════════════ */}
      <div className="mx-auto max-w-6xl px-4 lg:px-6 pb-16">
        <div className="lg:flex lg:gap-8">

          {/* ─── MAIN COLUMN ─── */}
          <main className="flex-1 min-w-0">

            {/* Mobile vote card */}
            <div className="lg:hidden mb-8">
              <PollVoteCard {...voteCardProps} />
            </div>

            {/* ─── TAB NAVIGATION ─── */}
            <div
              className="sticky z-30 bg-bg border-b border-border -mx-4 px-4 lg:mx-0 lg:px-0"
              style={{ top: heroVisible ? 0 : 52, transition: 'top 200ms ease-out' }}
            >
              <nav className="flex overflow-x-auto scrollbar-none" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
                {availableTabs.map(id => (
                  <button
                    key={id}
                    onClick={() => scrollToSection(id)}
                    className={`relative text-sm font-medium px-4 lg:px-5 py-3 whitespace-nowrap transition-colors cursor-pointer ${activeTab === id ? 'text-text' : 'text-text-tertiary hover:text-text-secondary'}`}
                  >
                    {TAB_LABELS[id]}
                    {activeTab === id && (
                      <motion.div
                        layoutId="poll-tab-underline"
                        className="absolute bottom-0 left-0 right-0 h-0.5"
                        style={{ backgroundColor: 'var(--saut-accent, #22c55e)' }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </button>
                ))}
              </nav>
            </div>

            {/* ═══════════════════ TAB SECTIONS ═══════════════════ */}

            {/* OVERVIEW */}
            <section id="section-overview" className="pt-8">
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
            </section>

            {/* CHART (expanded) */}
            {trends.length > 0 && (
              <section id="section-chart" className="pt-8 pb-4">
                <h3 className="text-base font-semibold text-text mb-4">Sentiment Chart</h3>
                <PollChart trends={trends} optionNames={optionNames} height={480} expanded showControls />
              </section>
            )}

            {/* VOICES */}
            {voices.length > 0 && (
              <section id="section-voices" className="pt-8 pb-4">
                <h3 className="text-lg font-semibold text-text mb-1">The Discourse</h3>
                <p className="text-sm text-text-tertiary mb-6">What people are actually saying</p>
                <PollVoices voices={voices} />
              </section>
            )}

            {/* TIMELINE */}
            {realEvents.length > 0 && (
              <section id="section-timeline" className="pt-8 pb-4">
                <h3 className="text-base font-semibold text-text mb-4">Timeline</h3>
                <PollTimeline events={realEvents} />
              </section>
            )}

            {/* SOURCES */}
            {sources.length > 0 && (
              <section id="section-sources" className="pt-8 pb-8">
                <h3 className="text-base font-semibold text-text mb-1">Sources</h3>
                <p className="text-sm text-text-tertiary mb-4">News coverage driving this conversation</p>
                <PollSources sources={sources} />
              </section>
            )}

            {/* ═══════════════════ BOTTOM CTA ═══════════════════ */}
            <section id="bottom-vote" className="py-12 border-t border-border">
              <div className="max-w-md mx-auto">
                <h2 className="text-xl font-semibold text-text text-center mb-6">Share your take</h2>
                <PollVoteCard {...voteCardProps} />
              </div>

              {/* Comments */}
              <div className="mt-10 max-w-2xl">
                <textarea
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder={isSignedIn ? 'What do you think?' : 'Sign in to share your take'}
                  maxLength={500}
                  disabled={!isSignedIn}
                  className="w-full p-3 rounded-lg border border-border bg-bg-secondary text-sm text-text placeholder:text-text-tertiary resize-none outline-none focus:border-text-faint transition-colors"
                  rows={2}
                />
                {commentText.trim() && (
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-text-tertiary">{commentText.length}/500</span>
                    <button onClick={handleComment} disabled={isCommenting}
                      className="text-sm font-semibold px-3 py-1.5 rounded-md cursor-pointer hover:bg-accent-soft"
                      style={{ color: 'var(--saut-accent, #22c55e)' }}
                    >{isCommenting ? 'Posting\u2026' : 'Post'}</button>
                  </div>
                )}
                {comments.length > 0 && (
                  <div className="mt-4">
                    {comments.map(c => (
                      <div key={c.id} className="py-3 border-t border-border-subtle">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-text">{c.userName}</span>
                          <span className="text-xs text-text-tertiary ml-auto">{relativeTime(c.createdAt)}</span>
                        </div>
                        <p className="text-sm text-text leading-relaxed">{c.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Related polls (bottom) */}
              {qualifiedRelated.length > 0 && (
                <div className="mt-12">
                  <h3 className="text-base font-semibold text-text mb-4">Related Polls</h3>
                  <PollRelated polls={qualifiedRelated} relatedOptions={relatedOptions} />
                </div>
              )}
            </section>
          </main>

          {/* ─── SIDEBAR ─── */}
          <aside className="hidden lg:block lg:w-[340px] lg:flex-shrink-0">
            <div className="sticky space-y-4" style={{ top: heroVisible ? 24 : 108 }}>
              <PollVoteCard {...voteCardProps} />

              {/* Stats card */}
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

      {/* ═══════════════════ SHARE SHEET ═══════════════════ */}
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
                  <span className="text-3xl font-semibold" style={{ color: CHART_COLORS[0] }}>{leading?.percentage ?? 0}%</span>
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

      {/* ═══════════════════ STICKY MOBILE VOTE CTA ═══════════════════ */}
      <AnimatePresence>
        {!heroVisible && !hasVoted && (
          <motion.div
            initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
            className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-bg border-t border-border px-4 py-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[0] }} />
              <span className="text-sm text-text tabular-nums">{leading?.percentage ?? 0}% leading</span>
            </div>
            <button
              onClick={() => document.getElementById('bottom-vote')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--saut-accent, #22c55e)' }}
            >Vote Now</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
