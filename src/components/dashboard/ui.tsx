'use client'

import React from 'react'
import { ExternalLink, Flag, FileText } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/* ─── Helpers ─────────────────────────────────────────────────────── */

export function getSentimentLabel(score: number): { label: string; color: string } {
  if (score >= 70) return { label: 'Strong', color: 'text-emerald-600' }
  if (score >= 55) return { label: 'Moderate', color: 'text-emerald-500' }
  if (score >= 45) return { label: 'Mixed', color: 'text-amber-500' }
  if (score >= 30) return { label: 'Weak', color: 'text-orange-500' }
  return { label: 'Critical', color: 'text-red-500' }
}

/* ─── SentimentBar ─────────────────────────────────────────────────── */

export function SentimentBar({ value }: { value: number }) {
  const color = value >= 60 ? '#22c55e' : value >= 45 ? '#eab308' : '#ef4444'
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-[5px] bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            width: `${value}%`,
            background: `linear-gradient(90deg, ${color}55, ${color})`,
            transition: 'width 0.6s ease',
          }}
        />
      </div>
      <span
        className="text-[12px] font-mono tabular-nums font-semibold w-6 text-right"
        style={{ color }}
      >
        {value}
      </span>
    </div>
  )
}

/* ─── Sparkline ────────────────────────────────────────────────────── */

export function Sparkline({
  data,
  width = 56,
  height = 20,
}: {
  data: number[]
  width?: number
  height?: number
}) {
  if (!data || data.length < 2) return <div style={{ width, height }} />
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - 2 - ((v - min) / range) * (height - 4),
  }))

  const first = pts[0]!
  let path = `M${first.x},${first.y}`
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1]!
    const curr = pts[i]!
    const t = 0.3
    const cp1x = prev.x + (curr.x - prev.x) * t
    const cp2x = curr.x - (curr.x - prev.x) * t
    path += ` C${cp1x},${prev.y} ${cp2x},${curr.y} ${curr.x},${curr.y}`
  }

  const up = data[data.length - 1]! >= data[0]!
  const color = up ? '#22c55e' : '#ef4444'
  const id = React.useId()

  return (
    <svg width={width} height={height} className="block flex-shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.12} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${path} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />
      <path d={path} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  )
}

/* ─── AreaChartSVG ─────────────────────────────────────────────────── */

interface AreaChartLine {
  data: number[]
  color: string
  label: string
}

export function AreaChartSVG({
  lines,
  labels,
  height = 200,
}: {
  lines: AreaChartLine[]
  labels: string[]
  height?: number
}) {
  const width = 600
  const pad = { top: 8, right: 8, bottom: 24, left: 32 }
  const w = width - pad.left - pad.right
  const h = height - pad.top - pad.bottom

  const allValues = lines.flatMap((l) => l.data)
  const min = Math.min(...allValues)
  const max = Math.max(...allValues)
  const range = max - min || 1

  function buildPath(data: number[]) {
    const pts = data.map((v, i) => ({
      x: pad.left + (i / (data.length - 1)) * w,
      y: pad.top + h - ((v - min) / range) * h,
    }))
    const f = pts[0]!
    let d = `M${f.x},${f.y}`
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1]!
      const curr = pts[i]!
      const t = 0.3
      const cp1x = prev.x + (curr.x - prev.x) * t
      const cp2x = curr.x - (curr.x - prev.x) * t
      d += ` C${cp1x},${prev.y} ${cp2x},${curr.y} ${curr.x},${curr.y}`
    }
    return { d, pts }
  }

  const yTicks = Array.from({ length: 5 }, (_, i) => min + (range / 4) * i)
  const labelStep = Math.max(1, Math.floor(labels.length / 6))

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none">
        {yTicks.map((v, i) => {
          const y = pad.top + h - ((v - min) / range) * h
          return (
            <g key={i}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#f3f4f6" strokeWidth={1} />
              <text x={pad.left - 4} y={y + 3} textAnchor="end" className="text-[9px] fill-gray-300 font-mono">
                {Math.round(v)}
              </text>
            </g>
          )
        })}
        {lines.map((line, li) => {
          const { d, pts } = buildPath(line.data)
          const gradId = `area-${li}`
          const lastPt = pts[pts.length - 1]!
          const firstPt = pts[0]!
          const areaPath = `${d} L${lastPt.x},${pad.top + h} L${firstPt.x},${pad.top + h} Z`
          return (
            <g key={li}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={line.color} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={line.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <path d={areaPath} fill={`url(#${gradId})`} />
              <path d={d} fill="none" stroke={line.color} strokeWidth={1.5} strokeLinecap="round" />
            </g>
          )
        })}
        {labels.map((l, i) =>
          i % labelStep === 0 ? (
            <text
              key={i}
              x={pad.left + (i / (labels.length - 1)) * w}
              y={height - 4}
              textAnchor="middle"
              className="text-[9px] fill-gray-300 font-mono"
            >
              {l}
            </text>
          ) : null,
        )}
      </svg>
      <div className="flex items-center gap-4 mt-2 ml-8">
        {lines.map((l) => (
          <div key={l.label} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }} />
            <span className="text-[11px] text-gray-400">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── VelocityBadge ────────────────────────────────────────────────── */

export function VelocityBadge({ value }: { value: number }) {
  const isSpike = value >= 3
  const isElevated = value >= 2
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
        isSpike
          ? 'bg-red-50 text-red-600 border-red-100'
          : isElevated
            ? 'bg-amber-50 text-amber-600 border-amber-100'
            : 'bg-gray-50 text-gray-500 border-gray-100'
      }`}
    >
      {isElevated && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isSpike ? 'bg-red-500' : 'bg-amber-500'}`} />}
      {value.toFixed(1)}×
    </span>
  )
}

/* ─── DeltaBadge ───────────────────────────────────────────────────── */

export function DeltaBadge({ value }: { value: number }) {
  const up = value > 0
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-mono font-semibold ${
        up ? 'bg-emerald-50 text-emerald-600' : value < 0 ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-400'
      }`}
    >
      {up ? '↑' : value < 0 ? '↓' : '—'}
      {value !== 0 && Math.abs(value)}
    </span>
  )
}

/* ─── CategoryPill ─────────────────────────────────────────────────── */

const catStyles: Record<string, { bg: string; text: string }> = {
  GOV: { bg: 'bg-red-50', text: 'text-red-600' },
  TECH: { bg: 'bg-blue-50', text: 'text-blue-600' },
  POL: { bg: 'bg-amber-50', text: 'text-amber-600' },
  ECON: { bg: 'bg-violet-50', text: 'text-violet-600' },
  INFRA: { bg: 'bg-cyan-50', text: 'text-cyan-600' },
  SOC: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  HEALTH: { bg: 'bg-pink-50', text: 'text-pink-600' },
}

export function CategoryPill({ cat }: { cat: string }) {
  const s = catStyles[cat] || catStyles.GOV!
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide ${s.bg} ${s.text}`}>
      {cat}
    </span>
  )
}

/* ─── OptionBars ───────────────────────────────────────────────────── */

export function OptionBars({
  options,
}: {
  options: { label: string; pct: number; color: string }[]
}) {
  return (
    <div className="space-y-3">
      {options.map((opt, i) => (
        <div key={i}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[12px] text-gray-600">{opt.label}</span>
            <span className="text-[12px] font-mono font-semibold" style={{ color: opt.color }}>
              {opt.pct}%
            </span>
          </div>
          <div className="w-full h-[6px] bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${opt.pct}%`,
                background: `linear-gradient(90deg, ${opt.color}44, ${opt.color})`,
                transition: 'width 0.8s ease',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─── VoiceCard ────────────────────────────────────────────────────── */

const stanceStyles: Record<string, string> = {
  Critical: 'bg-red-50 text-red-600 border-red-100',
  Supportive: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  Neutral: 'bg-gray-50 text-gray-500 border-gray-100',
  Divided: 'bg-amber-50 text-amber-600 border-amber-100',
}

export interface Voice {
  platform: string
  source: string
  time: string
  text: string
  stance: string
  topic: string
}

export function VoiceCard({ voice, onClick }: { voice: Voice; onClick?: () => void }) {
  return (
    <div
      className={`py-3 border-b border-gray-100 last:border-0 ${onClick ? 'cursor-pointer hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[11px] font-semibold text-gray-800">{voice.platform}</span>
        <span className="text-[11px] text-gray-300">·</span>
        <span className="text-[11px] text-gray-400">{voice.source}</span>
        <span className="ml-auto text-[10px] font-mono text-gray-300">{voice.time}</span>
      </div>
      <p className="text-[12.5px] text-gray-600 leading-[1.55] mb-2">&ldquo;{voice.text}&rdquo;</p>
      <div className="flex items-center gap-2">
        <span
          className={`text-[10px] font-medium px-2 py-[2px] rounded-full border ${stanceStyles[voice.stance] ?? stanceStyles.Neutral}`}
        >
          {voice.stance}
        </span>
        <span className="text-[10px] text-gray-300">{voice.topic}</span>
      </div>
    </div>
  )
}

/* ─── VoiceDetailSheet ─────────────────────────────────────────────── */

export interface VoiceDetail {
  id: string
  platform: string
  source: string
  author: string
  time: string
  fullText: string
  stance: string
  sentiment: number
  topic: string
  keywords: string[]
  threadTitle?: string
  replies?: number
  upvotes?: number
  engagementRank?: string
  linkedPolls?: { id: string; question: string }[]
  originalUrl?: string
}

export function VoiceDetailSheet({
  voice,
  open,
  onOpenChange,
}: {
  voice: VoiceDetail | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!voice) return null
  const sentLabel = getSentimentLabel(voice.sentiment)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[440px] sm:max-w-[440px] bg-white p-0 overflow-y-auto border-l border-gray-200"
      >
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-gray-100">
          <SheetTitle className="text-[14px] font-semibold text-gray-900">
            Voice Detail
          </SheetTitle>
        </SheetHeader>

        <div className="px-5 py-4 space-y-5">
          <div className="flex items-center gap-1.5 text-[12px]">
            <span className="font-semibold text-gray-800">{voice.platform}</span>
            <span className="text-gray-300">·</span>
            <span className="text-gray-400">{voice.source}</span>
            <span className="text-gray-300">·</span>
            <span className="text-gray-400">{voice.author}</span>
            <span className="ml-auto text-[10px] font-mono text-gray-300">{voice.time}</span>
          </div>

          <p className="text-[13px] text-gray-700 leading-[1.65] bg-gray-50 rounded-xl p-4 border border-gray-100">
            &ldquo;{voice.fullText}&rdquo;
          </p>

          <section>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">
              Classification
            </div>
            <div className="rounded-xl border border-gray-100 p-3.5 space-y-2.5">
              <Row label="Stance">
                <span
                  className={`px-2 py-[2px] rounded-full text-[10px] font-medium border ${stanceStyles[voice.stance] ?? stanceStyles.Neutral}`}
                >
                  {voice.stance}
                </span>
              </Row>
              <Row label="Sentiment">
                <span className="flex items-center gap-2">
                  <span className={`text-[11px] font-medium ${sentLabel.color}`}>
                    {sentLabel.label}
                  </span>
                  <span className="font-mono font-semibold text-gray-700">{voice.sentiment}</span>
                </span>
              </Row>
              <Row label="Topic">
                <span className="text-gray-700 font-medium">{voice.topic}</span>
              </Row>
              <Row label="Keywords">
                <div className="flex gap-1 flex-wrap justify-end">
                  {voice.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </Row>
            </div>
          </section>

          {(voice.threadTitle || voice.replies != null || voice.upvotes != null) && (
            <section>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">
                Context
              </div>
              <div className="rounded-xl border border-gray-100 p-3.5 space-y-2">
                {voice.threadTitle && (
                  <Row label="Thread">
                    <span className="text-gray-700 font-medium truncate max-w-[200px]">
                      {voice.threadTitle}
                    </span>
                  </Row>
                )}
                <div className="flex items-center gap-3 text-[12px] text-gray-500">
                  {voice.replies != null && (
                    <span>
                      Replies:{' '}
                      <span className="font-medium text-gray-700">{voice.replies}</span>
                    </span>
                  )}
                  {voice.upvotes != null && (
                    <span>
                      Upvotes:{' '}
                      <span className="font-medium text-gray-700">
                        {voice.upvotes.toLocaleString()}
                      </span>
                    </span>
                  )}
                </div>
                {voice.engagementRank && (
                  <div className="text-[11px] text-emerald-600 font-medium">
                    {voice.engagementRank}
                  </div>
                )}
              </div>
            </section>
          )}

          {voice.linkedPolls && voice.linkedPolls.length > 0 && (
            <section>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">
                Linked Polls
              </div>
              <div className="rounded-xl border border-gray-100 overflow-hidden">
                {voice.linkedPolls.map((poll, i) => (
                  <div
                    key={poll.id}
                    className={`px-3.5 py-2.5 text-[12px] text-gray-700 ${i > 0 ? 'border-t border-gray-100' : ''} hover:bg-gray-50 transition-colors cursor-pointer`}
                  >
                    <span className="text-amber-500 mr-1.5">★</span>
                    {poll.question}
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex items-center gap-2 pt-1">
            {voice.originalUrl && !voice.originalUrl.includes('reddit.com/r/') && (
              <a
                href={voice.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <ExternalLink size={13} /> Open Original
              </a>
            )}
            <button className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              <Flag size={13} /> Flag
            </button>
            <button className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              <FileText size={13} /> Add to Report
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <span className="text-gray-400">{label}</span>
      {children}
    </div>
  )
}

/* ─── TimePills ────────────────────────────────────────────────────── */

export function TimePills({
  value,
  onChange,
  options = ['24h', '7d', '30d', '90d'],
}: {
  value: string
  onChange: (v: string) => void
  options?: string[]
}) {
  return (
    <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
      {options.map((r) => (
        <button
          key={r}
          className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
            value === r ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-100'
          }`}
          onClick={() => onChange(r)}
        >
          {r}
        </button>
      ))}
    </div>
  )
}

/* ─── EmptyState ───────────────────────────────────────────────────── */

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6">
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3">
        <span className="text-[18px]">◎</span>
      </div>
      <div className="text-[14px] font-semibold text-gray-900 mb-1">{title}</div>
      <p className="text-[13px] text-gray-400 text-center max-w-[280px] leading-[1.5]">
        {description}
      </p>
      {actionLabel && actionHref && (
        <a
          href={actionHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <ExternalLink size={13} /> {actionLabel}
        </a>
      )}
    </div>
  )
}

/* ─── StatsBar ─────────────────────────────────────────────────────── */

export function StatsBar({ items }: { items: { label: string; value: string | number }[] }) {
  return (
    <div className="flex items-center gap-6 px-5 py-2.5 bg-gray-50/60 border-b border-gray-100">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
            {item.label}
          </span>
          <span className="text-[13px] font-semibold text-gray-900 tabular-nums">{item.value}</span>
        </div>
      ))}
    </div>
  )
}

/* ─── SectionHeader ────────────────────────────────────────────────── */

export function SectionHeader({ label }: { label: string }) {
  return (
    <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">
      {label}
    </div>
  )
}

/* ─── PageHeader ───────────────────────────────────────────────────── */

export function PageHeader({
  title,
  children,
}: {
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 bg-white/80 backdrop-blur-sm border-b border-gray-100">
      <h1 className="text-[14px] font-semibold text-gray-900">{title}</h1>
      {children}
    </div>
  )
}
