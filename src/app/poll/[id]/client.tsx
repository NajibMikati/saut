'use client'

import { useState, useMemo, useCallback, useEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import type { Poll, PollResult, PollTrend, PollOption } from '@/types'
import type { SeedSource, SeedVoice } from '@/lib/seed'
import { timeAgo, isRTL } from '@/lib/utils'
import { TrendChart } from '@/components/TrendChart'
import { Share2, Link2, ImageDown, Bookmark } from 'lucide-react'
import { SiX } from 'react-icons/si'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'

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

const CHART_HEX = ['#16A34A', '#2563EB', '#D97706', '#7C3AED']
const STANCE_CLASS: Record<string, string> = { Supportive: 'text-saut-supportive', Critical: 'text-saut-critical', Neutral: 'text-saut-neutral', Divided: 'text-saut-divided' }
const PLAT_ICON: Record<string, { icon: string; color: string }> = { x: { icon: '𝕏', color: '' }, reddit: { icon: '⬡', color: '#FF4500' }, hackernews: { icon: 'Y', color: '#FF6600' }, youtube: { icon: '▶', color: '#FF0000' }, telegram: { icon: '✈', color: '#229ED9' }, news: { icon: '📰', color: '' } }

function shortTime(d?: string): string { if (!d) return ''; const s = Date.now() - new Date(d).getTime(); const m = Math.floor(s / 60_000); if (m < 60) return m < 1 ? 'now' : `${m}m`; const h = Math.floor(m / 60); if (h < 24) return `${h}h`; const dy = Math.floor(h / 24); if (dy < 7) return `${dy}d`; if (dy < 30) return `${Math.floor(dy / 7)}w`; return `${Math.floor(dy / 30)}mo` }
function fmtEng(n?: number, p?: string): string { if (!n) return ''; const s = p === 'reddit' || p === 'hackernews' ? '↑' : '♥'; return n >= 1000 ? `${s} ${(n / 1000).toFixed(1)}K` : `${s} ${n}` }
function extractDomain(url: string): string { try { if (url.includes('news.google.com')) { const m = url.match(/url=(https?[^&]+)/); if (m) return new URL(decodeURIComponent(m[1]!)).hostname.replace('www.', '') } return new URL(url).hostname.replace('www.', '') } catch { return 'news.google.com' } }

function ShareBtn({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 group cursor-pointer">
      <div className="w-12 h-12 rounded-2xl bg-bg-tertiary/50 hover:bg-bg-tertiary flex items-center justify-center text-text transition-colors duration-150">{icon}</div>
      <span className="text-[11px] text-text-tertiary">{label}</span>
    </button>
  )
}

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
  const [showShare, setShowShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const [voiceSort, setVoiceSort] = useState<'top' | 'recent'>('top')
  const [showAllSources, setShowAllSources] = useState(false)
  const [showAllEvents, setShowAllEvents] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [isCommenting, setIsCommenting] = useState(false)
  const [comments, setComments] = useState<CommentData[]>(initialComments)
  const [showStickyVote, setShowStickyVote] = useState(false)
  const voteRef = useRef<HTMLDivElement>(null)

  const { options } = result
  const optionNames = options.map(o => o.name)
  const leading = options[0]
  const latestVoiceTime = useMemo(() => { const d = voices.filter(v => v.postedAt).map(v => new Date(v.postedAt!).getTime()); return d.length ? new Date(Math.max(...d)).toISOString() : null }, [voices])
  const isDynamic = latestVoiceTime && (Date.now() - new Date(latestVoiceTime).getTime()) < 86_400_000
  const updatedAgo = timeAgo(latestVoiceTime ?? poll.updated_at ?? poll.created_at)
  const platCounts = useMemo(() => { const c: Record<string, number> = {}; for (const v of voices) c[v.platform] = (c[v.platform] ?? 0) + 1; return c }, [voices])
  const sortedVoices = useMemo(() => { const vs = [...voices]; if (voiceSort === 'top') vs.sort((a, b) => (b.engagement ?? 0) - (a.engagement ?? 0)); else vs.sort((a, b) => new Date(b.postedAt ?? 0).getTime() - new Date(a.postedAt ?? 0).getTime()); return vs.slice(0, 20) }, [voices, voiceSort])
  const topVoice = useMemo(() => voices.reduce((best, v) => (v.engagement ?? 0) > (best?.engagement ?? 0) ? v : best, voices[0]), [voices])
  const realEvents = useMemo(() => events.filter(e => e.label !== 'Poll created'), [events])
  const qualifiedRelated = useMemo(() => relatedPolls.filter(rp => (relatedOptions[rp.id] ?? []).reduce((s, o) => s + o.post_count, 0) >= 10).slice(0, 3), [relatedPolls, relatedOptions])
  const pollUrl = typeof window !== 'undefined' ? window.location.href : `https://www.saut.app/poll/${poll.id}`
  const shareText = hasVoted && selectedOption ? `I voted "${selectedOption}" on: ${poll.topic} — ${leading?.percentage ?? 0}% of discourse agrees.` : `${poll.topic} — ${leading?.percentage ?? 0}% say "${leading?.name ?? ''}". What do you think?`

  useEffect(() => { if (hasVoted || typeof window === 'undefined') return; const el = voteRef.current; if (!el) return; const obs = new IntersectionObserver(([e]) => setShowStickyVote(!e!.isIntersecting), { threshold: 0 }); obs.observe(el); return () => obs.disconnect() }, [hasVoted])

  const handleVote = useCallback(async () => {
    if (!selectedOption || isVoting) return; setIsVoting(true); setVoteError(null)
    if (!isSignedIn) { const l = JSON.parse(localStorage.getItem('saut_votes') || '{}'); if (l[poll.id]) { setVoteError('You already voted.'); setIsVoting(false); return }; l[poll.id] = selectedOption; localStorage.setItem('saut_votes', JSON.stringify(l)) }
    try { const r = await fetch('/api/polls/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId: poll.id, optionName: selectedOption }) }); const d = await r.json(); if (d.success) { setHasVoted(true); setVoteCounts(d.counts); setVoteTotal(d.total); setShowShare(true) } else setVoteError(d.error || 'Failed.') } catch { if (!isSignedIn) { setHasVoted(true); setShowShare(true) } else setVoteError('Network error.') } finally { setIsVoting(false) }
  }, [selectedOption, isVoting, isSignedIn, poll.id])

  const handleComment = useCallback(async () => {
    if (!commentText.trim() || isCommenting || !isSignedIn) return; setIsCommenting(true)
    try { const r = await fetch('/api/polls/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId: poll.id, content: commentText.trim(), optionName: selectedOption }) }); const d = await r.json(); if (d.success && d.comment) { setComments(p => [{ id: d.comment.id, userName: d.comment.user_name, userAvatar: d.comment.user_avatar, content: d.comment.content, optionName: d.comment.option_name, likes: 0, createdAt: d.comment.created_at }, ...p]); setCommentText('') } } catch {} finally { setIsCommenting(false) }
  }, [commentText, isCommenting, isSignedIn, poll.id, selectedOption])

  const visibleSources = showAllSources ? sources : sources.slice(0, 6)
  const visibleEvents = showAllEvents ? realEvents : realEvents.slice(0, 5)

  function VoteWidget({ className = '' }: { className?: string }) {
    return (
      <div className={`bg-bg-secondary border border-border rounded-xl p-5 ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[14px] font-semibold text-text">{hasVoted ? 'Voted ✓' : 'Cast Your Vote'}</span>
          {countries[0] && <span className="text-[20px]">{countries[0].flag}</span>}
        </div>
        <div className="flex flex-col gap-2">
          {options.map((opt, i) => {
            const sel = selectedOption === opt.name
            const pct = voteTotal > 0 ? Math.round(((voteCounts[opt.name] ?? 0) / voteTotal) * 100) : opt.percentage
            const c = CHART_HEX[i % CHART_HEX.length]
            return (
              <button key={opt.name} onClick={() => { if (!hasVoted) setSelectedOption(opt.name) }} disabled={hasVoted}
                className="w-full text-left rounded-lg px-3 py-2.5 transition-all duration-150 border"
                style={{ borderColor: sel ? c : 'var(--saut-border)', borderWidth: sel ? 2 : 1, backgroundColor: sel ? `${c}08` : 'transparent', cursor: hasVoted ? 'default' : 'pointer' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full border-2 shrink-0" style={{ borderColor: sel ? c : 'var(--saut-border)', backgroundColor: sel ? c : 'transparent' }} />
                    <span className="text-[14px] text-text">{opt.name}</span>
                  </div>
                  <span className="text-[14px] font-semibold text-text tabular-nums">{pct}%</span>
                </div>
                <div className="mt-1.5 h-1 rounded-full overflow-hidden bg-bg-tertiary">
                  <div className="h-full rounded-full transition-all duration-300 ease-out" style={{ width: `${pct}%`, backgroundColor: c }} />
                </div>
              </button>
            )
          })}
        </div>
        <AnimatePresence>
          {selectedOption && !hasVoted && (
            <motion.button onClick={handleVote} disabled={isVoting} className="mt-3 w-full h-11 rounded-lg text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--saut-accent)' }} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{isVoting ? 'Voting...' : 'Cast Your Vote'}</motion.button>
          )}
        </AnimatePresence>
        {hasVoted && <p className="mt-3 pt-3 border-t border-border text-[13px] text-text-secondary text-center">{(() => { const p = voteTotal > 0 ? Math.round(((voteCounts[selectedOption ?? ''] ?? 0) / voteTotal) * 100) : 0; return p > 50 ? `${p}% of voters agree` : p > 0 ? `Only ${p}% agree — minority view` : 'Thanks for voting' })()}</p>}
        {!hasVoted && !isSignedIn && <p className="mt-2 text-[12px] text-text-tertiary text-center">No sign-in required</p>}
        {voteTotal >= 5 && <p className="mt-1 text-[12px] text-text-tertiary text-center">{voteTotal} votes</p>}
        {voteTotal < 5 && !hasVoted && <p className="mt-2 text-[12px] text-text-tertiary text-center">Be one of the first to vote</p>}
        {voteError && <p className="mt-2 text-[12px] text-saut-critical font-medium">{voteError}</p>}
      </div>
    )
  }

  return (
    <div className="bg-bg min-h-screen">
      {/* ─── HEADER — no border, flush ─── */}
      <header className="mx-auto max-w-6xl px-4 lg:px-6">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-1.5 text-[14px] text-text-tertiary">
            <button onClick={() => router.back()} className="hover:text-text transition-colors cursor-pointer">← Back</button>
            <span>·</span>
            <span>{poll.category}</span>
            {isDynamic && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full animate-saut-pulse" style={{ backgroundColor: 'var(--saut-accent)' }} />
                  <span className="text-[12px]">Dynamic</span>
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-bg-tertiary transition-colors cursor-pointer">
              <Bookmark className="w-4 h-4 text-text-tertiary" />
            </button>
            <button onClick={() => setShowShare(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-[13px] text-text-tertiary hover:text-text hover:border-text-tertiary transition-colors cursor-pointer">
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 lg:px-6 pb-16">
        <div className="lg:flex lg:gap-8">
          {/* ─── MAIN CONTENT ─── */}
          <main className="flex-1 min-w-0 pt-6">
            <h1 className="text-[24px] sm:text-[28px] font-medium leading-tight text-text max-w-[720px]">{poll.topic}</h1>
            <div className="mt-4 mb-2">
              <span className="text-[40px] sm:text-[48px] font-semibold tabular-nums leading-none" style={{ color: CHART_HEX[0] }}>{leading?.percentage ?? 0}%</span>
            </div>
            <p className="text-[16px] text-text-secondary mb-2">&ldquo;{leading?.name ?? ''}&rdquo;</p>
            <div className="flex items-center gap-2 text-[13px] text-text-tertiary mb-8">
              {leading && leading.delta_24h !== 0 && <span className={leading.delta_24h > 0 ? 'text-saut-supportive' : 'text-saut-critical'}>{leading.delta_24h > 0 ? '▲' : '▼'} {Math.abs(leading.delta_24h).toFixed(1)}</span>}
              <span>{voices.length} voices</span>
              <span className="text-text-faint">·</span>
              <span>Updated {updatedAgo}</span>
            </div>

            <div ref={voteRef} className="lg:hidden mb-8"><VoteWidget /></div>

            {/* CHART — TrendChart handles gating internally, shows bars if data is flat */}
            {options.length > 0 && (
              <div className="mb-12">
                <TrendChart trends={trends} optionNames={optionNames} height={240} accentColor={CHART_HEX[0]} />
              </div>
            )}

            {/* CONTEXT — educational bio */}
            {pollBio && (
              <section className="mb-10">
                <h3 className="text-[16px] font-semibold text-text mb-3">Context</h3>
                <p className="text-[15px] text-text-secondary leading-[1.75]">{pollBio}</p>
              </section>
            )}

            {/* EVENTS — clickable timeline */}
            {realEvents.length > 0 && (
              <section className="mb-12">
                <h3 className="text-[16px] font-semibold text-text mb-4">Timeline</h3>
                <div className="space-y-0">
                  {visibleEvents.map((ev, i) => {
                    const dateLabel = (() => { const d = new Date(ev.date); const now = new Date(); const diff = now.getTime() - d.getTime(); const days = Math.floor(diff / 86_400_000); if (days === 0) return 'Today'; if (days === 1) return 'Yesterday'; if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) }) })()
                    const inner = (
                      <>
                        <p className="text-[12px] font-medium text-text-tertiary">{dateLabel}</p>
                        <p className={`text-[14px] mt-0.5 ${ev.url ? 'text-text group-hover:text-saut-supportive transition-colors' : 'text-text'}`}>{ev.label}</p>
                        {ev.url && <span className="text-[11px] text-text-tertiary mt-0.5 block">Read more →</span>}
                      </>
                    )
                    return (
                      <div key={`${ev.date}-${i}`} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${ev.type === 'recent' ? 'bg-saut-supportive' : 'bg-text-tertiary/40'}`} />
                          {i < visibleEvents.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
                        </div>
                        <div className="pb-4 min-w-0">
                          {ev.url ? (
                            <a href={ev.url} target="_blank" rel="noopener noreferrer" className="block group">{inner}</a>
                          ) : inner}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {realEvents.length > 5 && <button onClick={() => setShowAllEvents(!showAllEvents)} className="mt-2 text-[13px] text-text-tertiary hover:text-text cursor-pointer">{showAllEvents ? 'Show less' : `Show ${realEvents.length - 5} more`}</button>}
              </section>
            )}

            {/* AI SUMMARY */}
            {poll.community_summary && !pollBio && <div className="mb-12 bg-bg-secondary rounded-lg p-4"><p className="text-[14px] text-text-secondary leading-[1.7]">{poll.community_summary}</p></div>}

            {/* THE DISCOURSE */}
            {voices.length > 0 && (
              <section className="mb-12">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <h2 className="text-[18px] font-semibold text-text">The Discourse</h2>
                    <p className="text-[14px] text-text-tertiary mt-0.5">What people are actually saying</p>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <button onClick={() => setVoiceSort('top')} className={`text-[13px] pb-0.5 border-b-2 cursor-pointer ${voiceSort === 'top' ? 'font-semibold text-text border-text' : 'text-text-tertiary border-transparent'}`}>Top</button>
                    <button onClick={() => setVoiceSort('recent')} className={`text-[13px] pb-0.5 border-b-2 cursor-pointer ${voiceSort === 'recent' ? 'font-semibold text-text border-text' : 'text-text-tertiary border-transparent'}`}>Recent</button>
                  </div>
                </div>
                <div className="flex items-center gap-3 mb-6 mt-2">
                  {Object.entries(platCounts).map(([p, c]) => { const m = PLAT_ICON[p]; return <span key={p} className="flex items-center gap-1 text-[13px] text-text-tertiary"><span style={{ color: m?.color || undefined }}>{m?.icon ?? p}</span>{c}</span> })}
                </div>
                <div>
                  {sortedVoices.map((v, idx) => (
                    <div key={`${v.handle}-${idx}`} className="py-4 border-b border-border-subtle last:border-b-0">
                      {v === topVoice && voices.length > 5 && idx === 0 && <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-text-tertiary mb-1.5">Most discussed</span>}
                      <span className={`block text-[13px] font-semibold mb-1.5 ${STANCE_CLASS[v.stance ?? ''] ?? 'text-text-tertiary'}`}>{v.stance}</span>
                      <p className="text-[15px] leading-[1.65] text-text mb-2" dir={isRTL(v.quote) ? 'rtl' : 'ltr'}>{v.quote.length > 280 ? v.quote.slice(0, 280) + '…' : v.quote}</p>
                      <div className="flex items-center justify-between text-[13px] text-text-tertiary">
                        <span className="flex items-center gap-1">
                          {v.url ? <a href={v.url} target="_blank" rel="noopener noreferrer" className="hover:text-text hover:underline">{v.handle}</a> : v.handle}
                          {PLAT_ICON[v.platform] && <span style={{ color: PLAT_ICON[v.platform]!.color || undefined }}> · {PLAT_ICON[v.platform]!.icon}</span>}
                          {shortTime(v.postedAt) && <span> · {shortTime(v.postedAt)}</span>}
                        </span>
                        {fmtEng(v.engagement, v.platform) && <span className="tabular-nums">{fmtEng(v.engagement, v.platform)}</span>}
                      </div>
                    </div>
                  ))}
                </div>
                {voices.length < 5 && <p className="text-[13px] text-text-tertiary italic mt-4">Tracking voices across X, Reddit, and YouTube — more incoming</p>}
              </section>
            )}

            {/* SOURCES */}
            {sources.length > 0 && (
              <section className="mb-12">
                <h2 className="text-[18px] font-semibold text-text">Sources</h2>
                <p className="text-[14px] text-text-tertiary mt-0.5 mb-4">News coverage driving this conversation</p>
                <div>
                  {visibleSources.map((src, idx) => {
                    const dom = extractDomain(src.url ?? '')
                    return (
                      <a key={`${src.headline}-${idx}`} href={src.url || '#'} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 py-3 border-b border-border-subtle last:border-b-0 group hover:bg-bg-secondary -mx-2 px-2 rounded-lg transition-colors">
                        <img src={`https://www.google.com/s2/favicons?domain=${dom}&sz=32`} alt="" className="w-4 h-4 mt-0.5 shrink-0 rounded-sm" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        <div className="min-w-0 flex-1">
                          <span className="text-[12px] font-medium text-text-tertiary">{src.name}</span>
                          <p className="text-[14px] text-text group-hover:text-saut-supportive transition-colors line-clamp-2">{src.headline}</p>
                        </div>
                        <span className="text-[12px] text-text-tertiary shrink-0 ml-3 mt-0.5 whitespace-nowrap">{src.timeAgo}</span>
                      </a>
                    )
                  })}
                </div>
                {sources.length > 6 && <button onClick={() => setShowAllSources(!showAllSources)} className="mt-3 text-[13px] text-text-tertiary hover:text-text cursor-pointer">{showAllSources ? 'Show less' : `Show all ${sources.length} sources`}</button>}
              </section>
            )}

            {/* COMMENTS */}
            <section className="mb-12">
              <h2 className="text-[18px] font-semibold text-text mb-4">Share your take</h2>
              <textarea value={commentText} onChange={e => setCommentText(e.target.value)} placeholder={isSignedIn ? 'What do you think?' : 'Sign in to share your take'} maxLength={500} disabled={!isSignedIn} className="w-full p-3 rounded-lg border border-border bg-bg-secondary text-[14px] text-text placeholder:text-text-tertiary resize-none outline-none focus:border-text-tertiary transition-colors" rows={2} />
              {commentText.trim() && (
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[12px] text-text-tertiary">{commentText.length} / 500</span>
                  <button onClick={handleComment} disabled={isCommenting} className="text-[13px] font-semibold px-3 py-1.5 rounded-md cursor-pointer hover:bg-accent-soft" style={{ color: 'var(--saut-accent)' }}>{isCommenting ? 'Posting...' : 'Post'}</button>
                </div>
              )}
              {comments.length > 0 && <div>{comments.map(c => (<div key={c.id} className="py-3 border-t border-border-subtle"><div className="flex items-center gap-2 mb-1"><span className="text-[13px] font-semibold text-text">{c.userName}</span>{c.optionName && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--saut-accent)' }} />}<span className="text-[13px] text-text-tertiary ml-auto">{shortTime(c.createdAt)}</span></div><p className="text-[14px] text-text leading-relaxed">{c.content}</p></div>))}</div>}
            </section>
          </main>

          {/* ─── SIDEBAR — sticky with max-height ─── */}
          <aside className="hidden lg:block lg:w-[340px] lg:flex-shrink-0">
            <div className="sticky top-6 space-y-4 max-h-[calc(100vh-48px)] overflow-y-auto scrollbar-none">
              <VoteWidget />
              <div className="bg-bg-secondary border border-border rounded-xl p-5">
                {[
                  { label: 'Voices', value: `${voices.length}`, show: true },
                  { label: 'Platforms', value: Object.keys(platCounts).map(p => p === 'x' ? 'X' : p === 'reddit' ? 'Reddit' : p === 'hackernews' ? 'HN' : p === 'youtube' ? 'YouTube' : p).join(', '), show: Object.keys(platCounts).length > 0 },
                  { label: 'Sources', value: `${sources.length}`, show: sources.length > 0 },
                  { label: 'Updated', value: updatedAgo, show: true },
                ].filter(r => r.show).map((row, i) => (
                  <div key={row.label} className={`flex justify-between py-2 ${i > 0 ? 'border-t border-border-subtle' : ''}`}>
                    <span className="text-[13px] text-text-tertiary">{row.label}</span>
                    <span className="text-[13px] font-medium text-text">{row.value}</span>
                  </div>
                ))}
              </div>
              {qualifiedRelated.length > 0 && (
                <div>
                  <h3 className="text-[14px] font-semibold text-text mb-3">Related</h3>
                  {qualifiedRelated.map(rp => { const rv = (relatedOptions[rp.id] ?? []).reduce((s, o) => s + o.post_count, 0); return (
                    <Link key={rp.id} href={`/poll/${rp.id}`} className="block py-3 border-b border-border-subtle last:border-b-0 hover:opacity-80 transition-opacity">
                      <p className="text-[14px] font-medium text-text leading-snug line-clamp-2">{rp.topic}</p>
                      <span className="text-[12px] text-text-tertiary mt-1">{rv} voices · {rp.category}</span>
                    </Link>
                  ) })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* ─── SHARE SHEET — clean, not Kalshi ─── */}
      <AnimatePresence>
        {showShare && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowShare(false)} className="fixed inset-0 bg-black/50 z-[100]" />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-[101] bg-bg border-t border-border rounded-t-2xl lg:bottom-auto lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-[420px] lg:rounded-2xl lg:border">
              <div className="flex justify-center pt-3 pb-1 lg:hidden"><div className="w-10 h-1 rounded-full bg-bg-tertiary" /></div>
              {/* Poll preview */}
              <div className="px-6 pt-3 pb-4">
                <p className="text-[11px] font-medium text-text-tertiary uppercase tracking-wider">{poll.category}</p>
                <p className="text-[16px] font-medium text-text mt-1 leading-snug">{poll.topic}</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-[28px] font-semibold" style={{ color: 'var(--saut-accent)' }}>{leading?.percentage ?? 0}%</span>
                  <span className="text-[14px] text-text-tertiary">&ldquo;{leading?.name}&rdquo;</span>
                </div>
                <p className="text-[12px] text-text-tertiary mt-1">{voices.length} voices analyzed</p>
                {hasVoted && selectedOption && <p className="text-[12px] text-text-secondary mt-1">You voted: &ldquo;{selectedOption}&rdquo;</p>}
              </div>
              <div className="border-t border-border" />
              <div className="px-6 py-5">
                <p className="text-[14px] text-text-tertiary text-center mb-5">Share</p>
                <div className="flex justify-between max-w-xs mx-auto">
                  <ShareBtn label={copied ? 'Copied!' : 'Link'} icon={<Link2 className="w-5 h-5" />} onClick={() => { navigator.clipboard.writeText(pollUrl); setCopied(true); setTimeout(() => setCopied(false), 2000) }} />
                  <ShareBtn label="Image" icon={<ImageDown className="w-5 h-5" />} onClick={() => window.open(`/api/og/${poll.id}`, '_blank')} />
                  <ShareBtn label="WhatsApp" icon={<FaWhatsapp className="w-5 h-5" />} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + pollUrl)}`, '_blank')} />
                  <ShareBtn label="Stories" icon={<FaInstagram className="w-5 h-5" />} onClick={() => { if (navigator.share) navigator.share({ title: poll.topic, url: pollUrl }); else window.open(`/api/og/${poll.id}`, '_blank') }} />
                  <ShareBtn label="X" icon={<SiX className="w-[18px] h-[18px]" />} onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(pollUrl)}`, '_blank')} />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* STICKY MOBILE CTA */}
      <AnimatePresence>
        {showStickyVote && !hasVoted && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-bg-secondary border-t border-border px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_HEX[0] }} /><span className="text-[14px] text-text tabular-nums">{leading?.percentage ?? 0}% leading</span></div>
            <button onClick={() => voteRef.current?.scrollIntoView({ behavior: 'smooth' })} className="px-5 py-2.5 rounded-lg text-[14px] font-semibold text-white cursor-pointer" style={{ backgroundColor: 'var(--saut-accent)' }}>Vote Now</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
