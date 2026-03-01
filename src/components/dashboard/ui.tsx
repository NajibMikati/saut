'use client'

import React from 'react'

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
        {/* Grid lines */}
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
        {/* Area fills + lines */}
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
        {/* X labels */}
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
      {/* Legend */}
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
  const isSpike = value >= 2.5
  const isElevated = value >= 1.8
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
      {isElevated && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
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

export function VoiceCard({ voice }: { voice: Voice }) {
  return (
    <div className="py-3 border-b border-gray-100 last:border-0">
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
