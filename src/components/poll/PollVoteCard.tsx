'use client'

import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { PollOption } from '@/types'

const COLORS = ['#22c55e', '#64748b', '#f97316', '#8b5cf6', '#06b6d4']

interface Props {
  options: PollOption[]
  countries: { name: string; flag: string; cca2: string }[]
  selectedOption: string | null
  hasVoted: boolean
  voteCounts: Record<string, number>
  voteTotal: number
  isVoting: boolean
  voteError: string | null
  isSignedIn: boolean
  onSelect: (name: string) => void
  onVote: () => void
  className?: string
}

export function PollVoteCard({
  options, countries, selectedOption, hasVoted, voteCounts, voteTotal,
  isVoting, voteError, isSignedIn, onSelect, onVote, className = '',
}: Props) {
  const [barsReady, setBarsReady] = useState(false)
  useEffect(() => { requestAnimationFrame(() => setBarsReady(true)) }, [])

  return (
    <div className={`bg-bg-secondary border border-border rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-text">{hasVoted ? 'Voted' : 'Cast Your Vote'}</span>
        {countries[0] && <span className="text-xl leading-none">{countries[0].flag}</span>}
      </div>

      <div className="flex flex-col gap-2">
        {options.map((opt, i) => {
          const sel = selectedOption === opt.name
          const pct = voteTotal > 0 ? Math.round(((voteCounts[opt.name] ?? 0) / voteTotal) * 100) : opt.percentage
          const c = COLORS[i % COLORS.length]!
          return (
            <button
              key={opt.name}
              onClick={() => { if (!hasVoted) onSelect(opt.name) }}
              disabled={hasVoted}
              className="w-full text-left rounded-lg px-3 py-2.5 transition-all duration-150 border"
              style={{
                borderColor: sel ? c : 'var(--saut-border)',
                borderWidth: sel ? 2 : 1,
                backgroundColor: sel ? `${c}08` : 'transparent',
                cursor: hasVoted ? 'default' : 'pointer',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full border-2 shrink-0 transition-colors"
                    style={{ borderColor: sel ? c : 'var(--saut-border)', backgroundColor: sel ? c : 'transparent' }}
                  />
                  <span className="text-sm text-text">{opt.name}</span>
                </div>
                <span className="text-sm font-semibold text-text tabular-nums">{pct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full overflow-hidden bg-bg-tertiary">
                <div
                  className="h-full rounded-full transition-all ease-out"
                  style={{
                    width: barsReady ? `${pct}%` : '0%',
                    transitionDuration: '600ms',
                    transitionDelay: `${i * 100}ms`,
                    backgroundColor: i === 0 ? '#22c55e' : `${c}80`,
                  }}
                />
              </div>
            </button>
          )
        })}
      </div>

      <AnimatePresence>
        {selectedOption && !hasVoted && (
          <motion.button
            onClick={onVote}
            disabled={isVoting}
            className="mt-3 w-full h-11 rounded-lg text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: 'var(--saut-accent, #22c55e)' }}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {isVoting ? 'Voting\u2026' : 'Cast Your Vote'}
          </motion.button>
        )}
      </AnimatePresence>

      {hasVoted && (
        <p className="mt-3 pt-3 border-t border-border text-xs text-text-secondary text-center">
          {(() => {
            const p = voteTotal > 0 ? Math.round(((voteCounts[selectedOption ?? ''] ?? 0) / voteTotal) * 100) : 0
            return p > 50 ? `${p}% of voters agree` : p > 0 ? `Only ${p}% agree \u2014 minority view` : 'Thanks for voting'
          })()}
        </p>
      )}
      {!hasVoted && !isSignedIn && <p className="mt-2 text-xs text-text-tertiary text-center">No sign-in required</p>}
      {voteTotal >= 5 && <p className="mt-1 text-xs text-text-tertiary text-center">{voteTotal} votes</p>}
      {voteTotal < 5 && !hasVoted && <p className="mt-2 text-xs text-text-tertiary text-center">Be one of the first to vote</p>}
      {voteError && <p className="mt-2 text-xs text-saut-critical font-medium">{voteError}</p>}
    </div>
  )
}
