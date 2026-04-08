'use client'

import { useState } from 'react'

interface TimelineEvent {
  date: string
  label: string
  url?: string
  impact: string | null
  type: 'source' | 'spike' | 'recent' | 'historical'
}

interface Props { events: TimelineEvent[] }

function fmtDate(s: string): string {
  const d = new Date(s)
  const now = new Date()
  const diff = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric'
  return d.toLocaleDateString('en-US', opts)
}

export function PollTimeline({ events }: Props) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? events : events.slice(0, 5)

  if (events.length === 0) return null

  return (
    <div>
      <div className="space-y-0">
        {visible.map((ev, i) => {
          const recent = ev.type === 'recent' || ev.type === 'source'
          const inner = (
            <>
              <p className="text-xs font-medium text-text-tertiary">{fmtDate(ev.date)}</p>
              <p className={`text-sm mt-0.5 leading-relaxed ${ev.url ? 'text-text group-hover:text-[#22c55e] transition-colors' : 'text-text'}`}>{ev.label}</p>
              {ev.url && <span className="text-xs text-text-tertiary mt-0.5 block">Read more &rarr;</span>}
            </>
          )
          return (
            <div key={`${ev.date}-${i}`} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${recent ? 'bg-[#22c55e]' : 'border-2 border-text-tertiary/40 bg-transparent'}`} />
                {i < visible.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
              </div>
              <div className="pb-5 min-w-0">
                {ev.url ? <a href={ev.url} target="_blank" rel="noopener noreferrer" className="block group">{inner}</a> : inner}
              </div>
            </div>
          )
        })}
      </div>
      {events.length > 5 && (
        <button onClick={() => setShowAll(!showAll)} className="text-sm text-text-tertiary hover:text-text transition-colors cursor-pointer">
          {showAll ? 'Show less' : `Show ${events.length - 5} more`}
        </button>
      )}
    </div>
  )
}
