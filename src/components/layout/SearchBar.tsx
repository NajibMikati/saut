'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

interface TrendingPoll {
  id: string
  topic: string
  percentage: number
  delta: number
  thumbnail?: string
}

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  trendingPolls?: TrendingPoll[]
}

const MOCK_TRENDING: TrendingPoll[] = [
  { id: 'poll-001', topic: 'Will Trump invoke emergency powers over the border in March?', percentage: 62, delta: 4 },
  { id: 'poll-008', topic: 'Will the Fed cut interest rates before June 2026?', percentage: 63, delta: 3 },
  { id: 'poll-003', topic: 'Who wins the NBA Championship 2026?', percentage: 28, delta: -2 },
  { id: 'poll-005', topic: 'Will Apple release a foldable iPhone in 2026?', percentage: 58, delta: 2 },
  { id: 'poll-006', topic: 'Will Elon Musk sell his stake in Tesla this year?', percentage: 72, delta: -1 },
  { id: 'poll-007', topic: 'Will Kendrick Lamar headline Coachella 2027?', percentage: 55, delta: 2 },
  { id: 'poll-004', topic: 'Will the USMNT qualify for the 2026 World Cup knockout stage?', percentage: 71, delta: 3 },
]

export function SearchBar({ value, onChange, trendingPolls }: SearchBarProps): React.ReactElement {
  const [focused, setFocused] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const trending = trendingPolls ?? MOCK_TRENDING

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
      setFocused(false)
    }
  }, [])

  const handleEscape = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setFocused(false)
      inputRef.current?.blur()
    }
  }, [])

  useEffect(() => {
    if (focused) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [focused, handleClickOutside, handleEscape])

  return (
    <div ref={containerRef} className="relative hidden sm:block w-[540px]">
      {/* Input */}
      <div className="relative">
        <svg
          className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
          style={{ color: '#9CA3AF' }}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search polls..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          className="h-10 w-full rounded-full pl-11 pr-4 text-sm bg-transparent outline-none"
          style={{
            border: focused ? '1px solid var(--color-text)' : '1px solid var(--color-border)',
            color: 'var(--color-text)',
          }}
        />
      </div>

      {/* Trending dropdown */}
      {focused && !value && (
        <div
          className="absolute top-[calc(100%+8px)] left-0 w-full overflow-hidden"
          style={{
            backgroundColor: 'var(--color-card)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.10)',
          }}
        >
          <div
            className="px-3 pt-3 pb-1.5"
            style={{ fontSize: '11px', letterSpacing: '0.05em', color: 'var(--color-muted)', textTransform: 'uppercase' }}
          >
            Trending
          </div>

          <div>
            {trending.map((poll) => (
              <a
                key={poll.id}
                href={`/poll/${poll.id}`}
                className="flex items-center gap-3 px-3 transition-colors"
                style={{ height: '48px' }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--color-card-hover)' }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent' }}
              >
                <div
                  className="shrink-0 rounded-lg overflow-hidden"
                  style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: 'var(--color-badge)',
                  }}
                >
                  {poll.thumbnail ? (
                    <img src={poll.thumbnail} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <svg
                        className="h-4 w-4"
                        style={{ color: 'var(--color-separator)' }}
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                        <path d="m7 11 4-4 4 4 4-4" />
                      </svg>
                    </div>
                  )}
                </div>

                <span
                  className="flex-1 truncate"
                  style={{ fontSize: '14px', fontWeight: 500, color: 'var(--color-text)' }}
                >
                  {poll.topic}
                </span>

                <div className="shrink-0 flex items-center gap-1.5">
                  <span
                    className="tabular-nums"
                    style={{ fontSize: '14px', fontWeight: 500, color: 'var(--color-muted)' }}
                  >
                    {poll.percentage}%
                  </span>
                  {poll.delta !== 0 && (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '12px',
                        fontWeight: 500,
                        color: poll.delta > 0 ? '#10B981' : '#EF4444',
                      }}
                    >
                      {poll.delta > 0 ? '▲' : '▼'} {Math.abs(poll.delta)}
                    </span>
                  )}
                  {poll.delta === 0 && (
                    <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>—</span>
                  )}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
