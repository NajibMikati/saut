'use client'

import React, { useState, useEffect } from 'react'
import { ExternalLink, Flag, FileText, Globe } from 'lucide-react'
import { isRTL } from '@/lib/utils'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/* ─── Platform marks ──────────────────────────────────────────────── */

const PLATFORM_BRAND: Record<string, { bg: string; color: string }> = {
  X:       { bg: '#000000', color: '#FFFFFF' },
  Twitter: { bg: '#000000', color: '#FFFFFF' },
  Reddit:  { bg: '#FF4500', color: '#FFFFFF' },
}

export function PlatformLogo({
  platform,
  size = 12,
  className = '',
}: {
  platform: string
  size?: number
  className?: string
}) {
  if (platform === 'X' || platform === 'Twitter') {
    return (
      <svg viewBox="0 0 1200 1227" fill="currentColor" aria-hidden="true" className={className} width={size} height={size}>
        <path d="M714.163 519.284 1160.89 0h-105.86L667.137 450.887 357.328 0H0l468.492 681.821L0 1226.37h105.866l409.625-476.151 327.181 476.151H1200L714.137 519.284h.026Zm-145 168.544-47.468-67.894L144.011 79.694h162.604l304.797 435.991 47.468 67.894 396.2 566.721H892.476L569.165 687.854v-.026Z" />
      </svg>
    )
  }
  if (platform === 'Reddit') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className} width={size} height={size}>
        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0Zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 2.62 12.23c0-.968.786-1.754 1.754-1.754.477 0 .898.182 1.207.49 1.207-.855 2.878-1.418 4.715-1.488l.901-4.237a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.948.617a1.245 1.245 0 0 1 1.246-1.165ZM7.563 14.704c0-.838.687-1.524 1.524-1.524.837 0 1.524.686 1.524 1.524 0 .837-.687 1.523-1.524 1.523-.837.003-1.524-.685-1.524-1.523Zm6.054 3.124c-.461.467-1.395.503-1.669.503-.274 0-1.208-.036-1.668-.503a.181.181 0 0 1 0-.257.181.181 0 0 1 .258 0c.29.291.911.395 1.41.395.499 0 1.121-.104 1.411-.395a.181.181 0 0 1 .258 0c.07.07.07.187 0 .257Zm-.598-1.6c-.838 0-1.524-.687-1.524-1.524 0-.838.686-1.524 1.524-1.524.837 0 1.523.686 1.523 1.524 0 .837-.686 1.523-1.523 1.523Z" />
      </svg>
    )
  }
  return null
}

export function PlatformAvatar({
  platform,
  size = 22,
  className = '',
}: {
  platform: string
  size?: number
  className?: string
}) {
  const meta = PLATFORM_BRAND[platform]
  if (!meta) return null
  const logoSize = Math.round(size * 0.46)
  return (
    <span
      className={`flex items-center justify-center rounded-full shrink-0 ${className}`}
      style={{ backgroundColor: meta.bg, color: meta.color, width: size, height: size }}
      aria-label={platform}
    >
      <PlatformLogo platform={platform} size={logoSize} />
    </span>
  )
}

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
        className="text-[12px] font-mono tabular-nums font-semibold w-7 text-right shrink-0"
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
  Governance: { bg: 'bg-red-50', text: 'text-red-600' },
  TECH: { bg: 'bg-blue-50', text: 'text-blue-600' },
  Technology: { bg: 'bg-blue-50', text: 'text-blue-600' },
  POL: { bg: 'bg-amber-50', text: 'text-amber-600' },
  Politics: { bg: 'bg-amber-50', text: 'text-amber-600' },
  ECON: { bg: 'bg-violet-50', text: 'text-violet-600' },
  Economy: { bg: 'bg-violet-50', text: 'text-violet-600' },
  INFRA: { bg: 'bg-cyan-50', text: 'text-cyan-600' },
  Infrastructure: { bg: 'bg-cyan-50', text: 'text-cyan-600' },
  SOC: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  Society: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  HEALTH: { bg: 'bg-pink-50', text: 'text-pink-600' },
  Healthcare: { bg: 'bg-pink-50', text: 'text-pink-600' },
  Geopolitics: { bg: 'bg-orange-50', text: 'text-orange-600' },
  Security: { bg: 'bg-slate-100', text: 'text-slate-600' },
  Environment: { bg: 'bg-lime-50', text: 'text-lime-600' },
  Education: { bg: 'bg-indigo-50', text: 'text-indigo-600' },
}

const CAT_SHORT: Record<string, string> = {
  Governance: 'GOV', Economy: 'ECON', Infrastructure: 'INFRA',
  Society: 'SOC', Geopolitics: 'GEO', Technology: 'TECH',
  Healthcare: 'HLTH', Education: 'EDU', Security: 'SEC',
  Environment: 'ENV', Politics: 'POL',
}

export function CategoryPill({ cat }: { cat: string }) {
  const s = catStyles[cat] || { bg: 'bg-gray-50', text: 'text-gray-600' }
  const label = CAT_SHORT[cat] || cat
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide whitespace-nowrap ${s.bg} ${s.text}`}>
      {label}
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
          <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
            <span className="text-[12px] text-gray-600 truncate min-w-0">{opt.label}</span>
            <span className="text-[12px] font-mono font-semibold shrink-0" style={{ color: opt.color }}>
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
  const rtl = isRTL(voice.text)
  const lang = rtl ? 'ar' : 'en'
  const hasLogo = voice.platform === 'X' || voice.platform === 'Twitter' || voice.platform === 'Reddit'
  return (
    <div
      className={`py-3 border-b border-gray-100 last:border-0 ${onClick ? 'cursor-pointer hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-[background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center gap-1.5 mb-1 min-w-0">
        {hasLogo && <PlatformAvatar platform={voice.platform} size={16} />}
        <span className="text-[11px] font-semibold text-gray-800 shrink-0">{voice.platform}</span>
        <span className="text-[11px] text-gray-300 shrink-0">·</span>
        <span className="text-[11px] text-gray-400 truncate min-w-0">{voice.source}</span>
        {lang === 'ar' && (
          <span className="text-[9px] font-semibold px-1.5 py-px rounded bg-blue-50 text-blue-500 border border-blue-100 shrink-0">عربي</span>
        )}
        <span className="ml-auto text-[10px] font-mono text-gray-300 shrink-0">{voice.time}</span>
      </div>
      <p
        className="text-[12.5px] text-gray-600 leading-[1.55] mb-2 line-clamp-3"
        dir={rtl ? 'rtl' : 'ltr'}
        style={rtl ? { textAlign: 'right', fontFamily: 'var(--font-noto-arabic), sans-serif' } : undefined}
      >
        &ldquo;{voice.text}&rdquo;
      </p>
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`text-[10px] font-medium px-2 py-[2px] rounded-full border shrink-0 ${stanceStyles[voice.stance] ?? stanceStyles.Neutral}`}
        >
          {voice.stance}
        </span>
        <span className="text-[10px] text-gray-300 truncate min-w-0">{voice.topic}</span>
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
  summary?: string
  tag?: string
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
  const [liveSummary, setLiveSummary] = useState<string | null>(null)
  const [liveTag, setLiveTag] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [lastId, setLastId] = useState<string | null>(null)

  useEffect(() => {
    if (!voice || !open) return
    if (voice.id === lastId) return

    setLastId(voice.id)

    if (voice.summary) {
      setLiveSummary(voice.summary)
      setLiveTag(voice.tag ?? null)
      return
    }

    setLiveSummary(null)
    setLiveTag(null)
    setLoading(true)

    fetch('/api/dashboard/voice-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: voice.fullText,
        topic: voice.topic,
        stance: voice.stance,
        platform: voice.platform,
      }),
    })
      .then(r => r.json())
      .then(data => {
        setLiveSummary(data.summary ?? null)
        setLiveTag(data.tag ?? null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [voice, open, lastId])

  useEffect(() => {
    if (!open) {
      setLastId(null)
      setLiveSummary(null)
      setLiveTag(null)
    }
  }, [open])

  if (!voice) return null
  const sStyle = stanceStyles[voice.stance] ?? stanceStyles.Neutral
  const rtl = isRTL(voice.fullText)
  const summary = liveSummary ?? voice.summary
  const tag = liveTag ?? voice.tag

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

        <div className="px-5 py-4 space-y-4">
          {/* Author + platform header */}
          <div className="flex items-center gap-2 text-[12px]">
            <PlatformAvatar platform={voice.platform} size={22} />
            <span className="font-semibold text-gray-800">{voice.platform}</span>
            <span className="text-gray-300">&middot;</span>
            <span className="text-gray-500 truncate">{voice.author}</span>
            <span className="ml-auto text-[10px] font-mono text-gray-300 shrink-0">{voice.time}</span>
          </div>

          {/* Dissection — always show, loading state if generating */}
          <div className="rounded-xl border border-gray-200 p-4">
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">
              What this voice is saying
            </div>
            {loading ? (
              <div className="flex items-center gap-2 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-pulse" />
                <span className="text-[12px] text-gray-400">Analyzing voice...</span>
              </div>
            ) : summary ? (
              <>
                <p className="text-[13px] text-gray-800 leading-[1.6] font-medium">{summary}</p>
                <div className="flex items-center gap-2 mt-3">
                  {tag && (
                    <span className={`text-[10px] font-semibold px-2 py-[2px] rounded-full border ${sStyle}`}>
                      {tag}
                    </span>
                  )}
                  <span className={`text-[10px] font-medium px-2 py-[2px] rounded-full border ${sStyle}`}>
                    {voice.stance}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-[12px] text-gray-400">Unable to analyze this voice.</p>
            )}
          </div>

          {/* Original quote — secondary */}
          <div>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">
              Original Post
            </div>
            <p
              className="text-[12.5px] text-gray-600 leading-[1.65] bg-gray-50 rounded-xl p-4 border border-gray-100"
              dir={rtl ? 'rtl' : 'ltr'}
              style={rtl ? { textAlign: 'right', fontFamily: 'var(--font-noto-arabic), sans-serif' } : undefined}
            >
              &ldquo;{voice.fullText}&rdquo;
            </p>
          </div>

          {/* Classification */}
          <section>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">
              Classification
            </div>
            <div className="rounded-xl border border-gray-100 p-3.5 space-y-2.5">
              <Row label="Stance">
                <span className={`px-2 py-[2px] rounded-full text-[10px] font-medium border ${sStyle}`}>
                  {voice.stance}
                </span>
              </Row>
              <Row label="Platform">
                <span className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <PlatformLogo platform={voice.platform} size={12} />
                  {voice.platform}
                </span>
              </Row>
              <Row label="Topic">
                <span className="text-gray-700 font-medium line-clamp-2">{voice.topic}</span>
              </Row>
              {voice.keywords.length > 0 && (
                <Row label="Tags">
                  <div className="flex gap-1 flex-wrap justify-end">
                    {voice.keywords.map((kw) => (
                      <span key={kw} className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                        {kw}
                      </span>
                    ))}
                  </div>
                </Row>
              )}
            </div>
          </section>

          {/* Engagement */}
          {(voice.upvotes != null && voice.upvotes > 0) && (
            <section>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">
                Engagement
              </div>
              <div className="rounded-xl border border-gray-100 p-3.5">
                <div className="flex items-center gap-4 text-[12px] text-gray-500">
                  <span>Interactions: <span className="font-semibold text-gray-700">{voice.upvotes.toLocaleString()}</span></span>
                </div>
              </div>
            </section>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            {voice.originalUrl && (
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
              <FileText size={13} /> Report
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 text-[12px] min-w-0">
      <span className="text-gray-400 shrink-0">{label}</span>
      <div className="min-w-0 text-right">{children}</div>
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
          className={`min-w-[40px] px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 text-center ${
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
    <div className="flex items-center flex-wrap gap-x-6 gap-y-1 px-5 py-2.5 bg-gray-50/60 border-b border-gray-100">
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
    <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-white/80 backdrop-blur-sm border-b border-gray-100 min-w-0">
      {title && <h1 className="text-[14px] font-semibold text-gray-900 truncate min-w-0">{title}</h1>}
      {children}
    </div>
  )
}
