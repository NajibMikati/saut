'use client'

import { useMemo } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { PollChart, CHART_COLORS } from './PollChart'
import type { PollTrend, PollOption } from '@/types'
import { FaXTwitter } from 'react-icons/fa6'
import { FaRedditAlien, FaYoutube, FaTelegram } from 'react-icons/fa'
import { SiBluesky } from 'react-icons/si'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

const PLAT_META: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
  x: { icon: FaXTwitter, color: '', label: 'X / Twitter' },
  reddit: { icon: FaRedditAlien, color: '#FF4500', label: 'Reddit' },
  youtube: { icon: FaYoutube, color: '#FF0000', label: 'YouTube' },
  telegram: { icon: FaTelegram, color: '#229ED9', label: 'Telegram' },
  bluesky: { icon: SiBluesky, color: '#0085FF', label: 'Bluesky' },
}

interface Props {
  trends: PollTrend[]
  options: PollOption[]
  optionNames: string[]
  voices: { platform: string; postedAt?: string }[]
  sources: { name: string }[]
  platCounts: Record<string, number>
}

function VolumeTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length || !label) return null
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 px-3 py-2">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-sm font-semibold text-text">{payload[0]!.value} voices</p>
    </div>
  )
}

export function PollInsights({ trends, options, optionNames, voices, sources, platCounts }: Props) {
  const totalVoices = voices.length

  const momentum = useMemo(() => {
    if (trends.length === 0) return []
    const now = Math.max(...trends.map(t => new Date(t.snapshot_at).getTime()))
    const weekAgo = now - 7 * 86_400_000
    return options.map((opt, i) => {
      const recent = trends.filter(t => t.option_name === opt.name).sort((a, b) => new Date(b.snapshot_at).getTime() - new Date(a.snapshot_at).getTime())
      const current = recent[0]?.percentage ?? opt.percentage
      const pastEntries = recent.filter(t => new Date(t.snapshot_at).getTime() <= weekAgo)
      const past = pastEntries.length > 0 ? pastEntries[0]!.percentage : (recent[recent.length - 1]?.percentage ?? current)
      const change = current - past
      return { name: opt.name, current, change, color: CHART_COLORS[i % CHART_COLORS.length]! }
    })
  }, [trends, options])

  const volumeData = useMemo(() => {
    const buckets: Record<string, number> = {}
    for (const v of voices) {
      if (v.postedAt) {
        const d = new Date(v.postedAt)
        const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        buckets[key] = (buckets[key] ?? 0) + 1
      }
    }
    return Object.entries(buckets).map(([date, count]) => ({ date, count })).slice(-14)
  }, [voices])

  const publications = useMemo(() => [...new Set(sources.map(s => s.name))], [sources])

  return (
    <div className="space-y-10">
      {/* Expanded Chart */}
      <div>
        <PollChart trends={trends} optionNames={optionNames} height={480} expanded showControls />
      </div>

      {/* Sentiment Distribution */}
      <div>
        <h3 className="text-base font-semibold text-text mb-4">Sentiment Distribution</h3>
        <div className="space-y-3">
          {options.map((opt, i) => {
            const c = CHART_COLORS[i % CHART_COLORS.length]!
            return (
              <div key={opt.name} className="flex items-center gap-3">
                <span className="text-sm text-text-secondary w-[45%] truncate">{opt.name}</span>
                <div className="flex-1 h-6 rounded bg-bg-tertiary overflow-hidden">
                  <div className="h-full rounded transition-all duration-500 ease-out" style={{ width: `${Math.max(opt.percentage, 1)}%`, backgroundColor: c }} />
                </div>
                <span className="text-sm font-semibold text-text tabular-nums w-12 text-right">{opt.percentage}%</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Momentum */}
      {momentum.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Momentum (7-day change)</h3>
          <div className="border border-border rounded-lg overflow-hidden">
            {momentum.map((m, i) => {
              const rising = m.change > 1
              const declining = m.change < -1
              return (
                <div key={m.name} className={`flex items-center justify-between px-4 py-3 ${i > 0 ? 'border-t border-border-subtle' : ''}`}>
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                    <span className="text-sm text-text truncate">{m.name}</span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-sm font-semibold text-text tabular-nums">{m.current.toFixed(0)}%</span>
                    <span className={`flex items-center gap-1 text-sm font-medium tabular-nums ${rising ? 'text-saut-supportive' : declining ? 'text-saut-critical' : 'text-text-tertiary'}`}>
                      {rising ? <TrendingUp className="w-3.5 h-3.5" /> : declining ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                      {m.change >= 0 ? '+' : ''}{m.change.toFixed(1)}
                    </span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${rising ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400' : declining ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                      {rising ? 'Rising' : declining ? 'Declining' : 'Stable'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Voice Volume */}
      {volumeData.length > 2 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Voice Activity</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={volumeData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid horizontal vertical={false} strokeDasharray="4 4" stroke="var(--saut-border, #e5e7eb)" strokeOpacity={0.6} />
              <XAxis dataKey="date" fontSize={11} stroke="var(--saut-text-muted, #9ca3af)" tickLine={false} axisLine={false} dy={8} />
              <YAxis fontSize={11} stroke="var(--saut-text-muted, #9ca3af)" tickLine={false} axisLine={false} width={30} allowDecimals={false} />
              <Tooltip content={<VolumeTooltip />} cursor={{ fill: 'var(--saut-border, #e5e7eb)', opacity: 0.3 }} isAnimationActive={false} />
              <Bar dataKey="count" fill="#94a3b8" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Platform Breakdown */}
      {Object.keys(platCounts).length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-4">Platform Breakdown</h3>
          <div className="border border-border rounded-lg overflow-hidden">
            {Object.entries(platCounts).sort((a, b) => b[1] - a[1]).map(([p, count], i) => {
              const meta = PLAT_META[p]
              const Icon = meta?.icon
              const pct = totalVoices > 0 ? Math.round((count / totalVoices) * 100) : 0
              return (
                <div key={p} className={`flex items-center justify-between px-4 py-3 ${i > 0 ? 'border-t border-border-subtle' : ''}`}>
                  <div className="flex items-center gap-3">
                    {Icon ? <span style={meta?.color ? { color: meta.color } : undefined}><Icon className="w-4 h-4" /></span> : <span className="text-sm">{p}</span>}
                    <span className="text-sm text-text">{meta?.label ?? p}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-text-secondary">{count} voices</span>
                    <span className="text-sm font-semibold text-text tabular-nums w-10 text-right">{pct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Source Coverage */}
      {sources.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-text mb-2">Source Coverage</h3>
          <p className="text-sm text-text-secondary">{sources.length} sources from {publications.length} publication{publications.length !== 1 ? 's' : ''} covering this topic</p>
        </div>
      )}
    </div>
  )
}
