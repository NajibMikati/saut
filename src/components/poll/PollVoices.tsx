'use client'

import { useState, useMemo } from 'react'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube, FaTelegram } from 'react-icons/fa'
import { SiBluesky } from 'react-icons/si'
import { Heart } from 'lucide-react'
import { isRTL } from '@/lib/utils'

interface Voice {
  name: string; handle: string; avatar: string; quote: string
  platform: string; side: 'for' | 'against'; stance?: string
  url?: string; engagement?: number; postedAt?: string
}

interface Props { voices: Voice[] }

const PLATFORM_META: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  x: { icon: FaXTwitter, color: '', label: 'X' },
  reddit: { icon: FaRedditAlien, color: '#FF4500', label: 'Reddit' },
  youtube: { icon: FaYoutube, color: '#FF0000', label: 'YouTube' },
  telegram: { icon: FaTelegram, color: '#229ED9', label: 'Telegram' },
  bluesky: { icon: SiBluesky, color: '#0085FF', label: 'Bluesky' },
}

const STANCE_STYLE: Record<string, string> = {
  Supportive: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Critical: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Divided: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Neutral: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

function relTime(d: string): string {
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

function fmtEng(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return `${n}`
}

export function PollVoices({ voices }: Props) {
  const [sort, setSort] = useState<'top' | 'recent'>('top')
  const [platFilter, setPlatFilter] = useState<Set<string>>(new Set())
  const [stanceFilter, setStanceFilter] = useState<string | null>(null)
  const [count, setCount] = useState(10)
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const platCounts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const v of voices) c[v.platform] = (c[v.platform] ?? 0) + 1
    return c
  }, [voices])

  const stances = useMemo(() => [...new Set(voices.map(v => v.stance).filter(Boolean))], [voices])

  const filtered = useMemo(() => {
    let vs = [...voices]
    if (platFilter.size > 0) vs = vs.filter(v => platFilter.has(v.platform))
    if (stanceFilter) vs = vs.filter(v => v.stance === stanceFilter)
    if (sort === 'top') vs.sort((a, b) => (b.engagement ?? 0) - (a.engagement ?? 0))
    else vs.sort((a, b) => new Date(b.postedAt ?? 0).getTime() - new Date(a.postedAt ?? 0).getTime())
    return vs
  }, [voices, sort, platFilter, stanceFilter])

  const visible = filtered.slice(0, count)

  function togglePlat(p: string) {
    setPlatFilter(prev => { const n = new Set(prev); if (n.has(p)) n.delete(p); else n.add(p); return n })
  }

  return (
    <div>
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-6">
        <div className="flex items-center gap-1">
          {(['top', 'recent'] as const).map(s => (
            <button key={s} onClick={() => setSort(s)}
              className={`text-sm px-2.5 py-1 rounded-md transition-colors cursor-pointer ${sort === s ? 'bg-bg-tertiary text-text font-medium' : 'text-text-tertiary hover:text-text'}`}
            >{s === 'top' ? 'Top' : 'Recent'}</button>
          ))}
        </div>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-center gap-1.5">
          {Object.entries(platCounts).map(([p, c]) => {
            const meta = PLATFORM_META[p]
            const Icon = meta?.icon
            const on = platFilter.has(p)
            return (
              <button key={p} onClick={() => togglePlat(p)}
                className={`flex items-center gap-1.5 text-sm px-2 py-1 rounded-md transition-colors cursor-pointer ${on ? 'bg-bg-tertiary text-text' : 'text-text-tertiary hover:text-text'}`}
              >
                {Icon ? <span style={meta.color ? { color: meta.color } : undefined}><Icon className="w-3.5 h-3.5" /></span> : <span className="text-xs">{p}</span>}
                <span className="tabular-nums">{c}</span>
              </button>
            )
          })}
        </div>
        {stances.length > 1 && (
          <>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-1">
              <button onClick={() => setStanceFilter(null)}
                className={`text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer ${!stanceFilter ? 'bg-bg-tertiary text-text font-medium' : 'text-text-tertiary hover:text-text'}`}
              >All</button>
              {stances.map(s => (
                <button key={s} onClick={() => setStanceFilter(stanceFilter === s ? null : (s ?? null))}
                  className={`text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer ${stanceFilter === s ? (STANCE_STYLE[s ?? ''] ?? '') : 'text-text-tertiary hover:text-text'}`}
                >{s}</button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Voice cards */}
      <div className="flex flex-col gap-3">
        {visible.map((v, idx) => {
          const meta = PLATFORM_META[v.platform]
          const Icon = meta?.icon
          const isExpanded = expanded.has(idx)
          const long = v.quote.length > 280
          return (
            <div key={`${v.handle}-${idx}`}
              className="rounded-lg border border-border-subtle p-4 hover:border-text-faint transition-colors duration-200"
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {Icon && <span style={meta?.color ? { color: meta.color } : undefined}><Icon className="w-4 h-4 shrink-0" /></span>}
                  {v.url ? (
                    <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate">{v.handle || v.name}</a>
                  ) : (
                    <span className="text-sm text-text-secondary truncate">{v.handle || v.name}</span>
                  )}
                </div>
                {v.stance && (
                  <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ml-2 ${STANCE_STYLE[v.stance] ?? STANCE_STYLE.Neutral}`}>{v.stance}</span>
                )}
              </div>
              <p
                className={`text-sm text-text leading-relaxed ${!isExpanded && long ? 'line-clamp-4' : ''}`}
                dir={isRTL(v.quote) ? 'rtl' : 'ltr'}
              >{v.quote}</p>
              {long && (
                <button onClick={() => setExpanded(prev => { const n = new Set(prev); if (n.has(idx)) n.delete(idx); else n.add(idx); return n })}
                  className="text-xs text-text-tertiary hover:text-text mt-1 cursor-pointer"
                >{isExpanded ? 'Show less' : 'Show more'}</button>
              )}
              <div className="flex items-center gap-2 mt-2.5 text-xs text-text-tertiary">
                {v.engagement != null && v.engagement > 0 && (
                  <span className="flex items-center gap-1 tabular-nums"><Heart className="w-3 h-3" />{fmtEng(v.engagement)}</span>
                )}
                {v.postedAt && (
                  <>
                    {v.engagement != null && v.engagement > 0 && <span className="text-text-faint">&middot;</span>}
                    <span>{relTime(v.postedAt)}</span>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length > count && (
        <button onClick={() => setCount(p => p + 10)}
          className="mt-4 w-full py-2.5 text-sm font-medium text-text-tertiary border border-border rounded-lg hover:bg-bg-secondary transition-colors cursor-pointer"
        >Load more voices</button>
      )}
    </div>
  )
}
