'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, MessageSquareText, Users, BarChart3, Newspaper } from 'lucide-react'
import {
  SentimentBar, DeltaBadge, CategoryPill, SectionHeader,
  VoiceDetailSheet, type VoiceDetail,
  PlatformLogo,
} from '@/components/dashboard/ui'
import { isRTL, formatHandle } from '@/lib/utils'

interface PollInfo {
  id: string
  topic: string
  category: string
  region: string
  status: string
  totalVoices: number
  createdAt: string
}

interface PollOption {
  id: string
  name: string
  percentage: number
  postCount: number
  delta24h: number
  sentimentScore: number
  keywords: string[]
}

interface Voice {
  id: number
  platform: string
  author: string
  text: string
  stance: string
  engagement: number
  url: string | null
  time: string
}

interface Source {
  id: string
  name: string
  headline: string
  url: string
  stance: string
  credibility: string
  publishedAt: string
}

interface Trend {
  option_name: string
  percentage: number
  snapshot_at: string
}

interface Insights {
  brief: string
  themes: { name: string; count: number; description: string; sentiment: string }[]
  quotes: { idx: number; reason: string }[]
  risk_assessment: string
  arabic_vs_english: string
}

interface VoiceSummary {
  idx: number
  summary: string
  tag: string
}

interface Props {
  poll: PollInfo
  options: PollOption[]
  voices: Voice[]
  trends: Trend[]
  sources: Source[]
}

const TABS = [
  { id: 'insights', label: 'Insights', icon: MessageSquareText },
  { id: 'voices', label: 'Voices', icon: Users },
  { id: 'breakdown', label: 'Breakdown', icon: BarChart3 },
  { id: 'sources', label: 'Sources', icon: Newspaper },
] as const

type TabId = typeof TABS[number]['id']

const PLATFORM_META: Record<string, { label: string; icon: string; bg: string; color: string; logoKey?: 'X' | 'Reddit' }> = {
  x: { label: 'X', icon: 'X', bg: '#000000', color: '#FFFFFF', logoKey: 'X' },
  reddit: { label: 'Reddit', icon: 'R', bg: '#FF4500', color: '#FFFFFF', logoKey: 'Reddit' },
  news: { label: 'News', icon: 'N', bg: '#4A90D9', color: '#fff' },
  hackernews: { label: 'HN', icon: 'Y', bg: '#FF6600', color: '#fff' },
  telegram: { label: 'TG', icon: 'T', bg: '#0088CC', color: '#fff' },
}

const STANCE_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  Critical: { color: '#EF4444', bg: 'rgba(239,68,68,0.06)', border: 'rgba(239,68,68,0.15)' },
  Supportive: { color: '#10B981', bg: 'rgba(16,185,129,0.06)', border: 'rgba(16,185,129,0.15)' },
  Neutral: { color: '#6B7280', bg: 'rgba(107,114,128,0.06)', border: 'rgba(107,114,128,0.15)' },
  Divided: { color: '#F59E0B', bg: 'rgba(245,158,11,0.06)', border: 'rgba(245,158,11,0.15)' },
}

const TAG_COLORS: Record<string, string> = {
  'Anti-establishment': '#EF4444',
  'Pro-reform': '#10B981',
  'Economic anxiety': '#F59E0B',
  'Diaspora perspective': '#6366F1',
  'Youth frustration': '#EC4899',
  'Sectarian concern': '#F97316',
  'Pragmatist': '#14B8A6',
  'Institutional trust': '#3B82F6',
  'Social justice advocate': '#8B5CF6',
  'Foreign policy hawk': '#DC2626',
}

function getTagColor(tag: string): string {
  return TAG_COLORS[tag] || '#6B7280'
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

export function PollDetailClient({ poll, options, voices, trends, sources }: Props) {
  const [tab, setTab] = useState<TabId>('insights')
  const [insights, setInsights] = useState<Insights | null>(null)
  const [summaries, setSummaries] = useState<VoiceSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)
  const [stanceFilter, setStanceFilter] = useState<string>('All')

  const arabicCount = useMemo(() => voices.filter(v => isRTL(v.text)).length, [voices])
  const englishCount = voices.length - arabicCount

  const stanceCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const v of voices) counts[v.stance] = (counts[v.stance] ?? 0) + 1
    return counts
  }, [voices])

  const platformCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const v of voices) counts[v.platform] = (counts[v.platform] ?? 0) + 1
    return counts
  }, [voices])

  const filteredVoices = useMemo(() => {
    if (stanceFilter === 'All') return voices
    return voices.filter(v => v.stance === stanceFilter)
  }, [voices, stanceFilter])

  const summaryMap = useMemo(() => {
    const map = new Map<number, VoiceSummary>()
    for (const s of summaries) map.set(s.idx, s)
    return map
  }, [summaries])

  useEffect(() => {
    setLoading(true)
    fetch(`/api/dashboard/polls/${poll.id}/insights`)
      .then(r => r.json())
      .then(data => {
        setInsights(data.insights)
        setSummaries(data.summaries ?? [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [poll.id])

  function openVoice(v: Voice) {
    const sm = summaryMap.get(voices.indexOf(v))
    setVoiceSheet({
      id: String(v.id),
      platform: v.platform,
      source: v.author,
      author: v.author,
      time: timeAgo(v.time),
      fullText: v.text,
      stance: v.stance,
      sentiment: 50,
      topic: poll.topic,
      keywords: sm ? [sm.tag] : [],
      replies: Math.floor(v.engagement * 0.15),
      upvotes: v.engagement,
      originalUrl: v.url ?? undefined,
      summary: sm?.summary,
      tag: sm?.tag,
    })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3 mb-2.5">
          <Link href="/dashboard/polls" className="text-gray-400 hover:text-gray-600 transition-colors shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <CategoryPill cat={poll.category} />
          <span className="text-[11px] text-gray-400">{poll.region}</span>
          <span className="text-[11px] text-gray-300">&middot;</span>
          <span className="text-[11px] text-gray-400">{timeAgo(poll.createdAt)}</span>
        </div>
        <h1 className="text-[16px] font-semibold text-gray-900 leading-snug mb-3 max-w-[960px]">{poll.topic}</h1>

        <div className="flex items-center gap-x-2.5 gap-y-1.5 flex-wrap">
          <Chip label="Voices" value={voices.length} />
          <Chip label="Arabic" value={arabicCount} />
          <Chip label="English" value={englishCount} />
          <span className="w-px h-4 bg-gray-200" />
          {Object.entries(platformCounts).map(([plat, count]) => {
            const meta = PLATFORM_META[plat]
            return meta ? (
              <span key={plat} className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums rounded-full px-2.5 py-0.5 bg-gray-50 border border-gray-100 text-gray-600">
                {meta.logoKey ? <PlatformLogo platform={meta.logoKey} size={10} /> : <span className="text-[9px] font-bold opacity-60">{meta.icon}</span>}
                {count}
              </span>
            ) : null
          })}
          <span className="w-px h-4 bg-gray-200" />
          {Object.entries(stanceCounts).map(([stance, count]) => {
            const s = STANCE_STYLES[stance]
            return s ? (
              <span key={stance} className="text-[11px] font-medium px-2.5 py-0.5 rounded-full" style={{ backgroundColor: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
                {stance} {count}
              </span>
            ) : null
          })}
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-0 px-6 border-b border-gray-100">
        {TABS.map(t => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-colors ${
                active ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              <Icon size={13} />
              {t.label}
              {t.id === 'voices' && <span className="text-[10px] text-gray-400 ml-0.5">({voices.length})</span>}
              {t.id === 'sources' && <span className="text-[10px] text-gray-400 ml-0.5">({sources.length})</span>}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {tab === 'insights' && <InsightsTab insights={insights} loading={loading} voices={voices} />}
        {tab === 'voices' && (
          <VoicesTab
            voices={filteredVoices}
            summaryMap={summaryMap}
            stanceFilter={stanceFilter}
            setStanceFilter={setStanceFilter}
            stanceCounts={stanceCounts}
            onVoiceClick={openVoice}
            allVoices={voices}
          />
        )}
        {tab === 'breakdown' && <BreakdownTab options={options} voices={voices} />}
        {tab === 'sources' && <SourcesTab sources={sources} />}
      </div>

      <VoiceDetailSheet voice={voiceSheet} open={!!voiceSheet} onOpenChange={o => { if (!o) setVoiceSheet(null) }} />
    </div>
  )
}

/* ─── Chip ─── */
function Chip({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px]">
      <span className="font-medium text-gray-400 uppercase tracking-wide">{label}</span>
      <span className="font-semibold text-gray-700 tabular-nums">{value}</span>
    </div>
  )
}

/* ─── Insights Tab ─── */

function InsightsTab({ insights, loading, voices }: {
  insights: Insights | null
  loading: boolean
  voices: Voice[]
}) {
  if (loading) {
    return (
      <div className="px-6 py-16 text-center">
        <div className="inline-flex items-center gap-2.5 text-[13px] text-gray-400">
          <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-pulse" />
          Analyzing public sentiment...
        </div>
      </div>
    )
  }

  if (!insights) {
    return <div className="px-6 py-16 text-center text-[13px] text-gray-400">Unable to generate insights for this poll.</div>
  }

  return (
    <div className="px-6 py-5 max-w-[960px] mx-auto w-full space-y-7">
      {/* Intelligence Brief */}
      <section>
        <SectionHeader label="Intelligence Brief" />
        <div className="bg-gray-50/70 rounded-[14px] border border-gray-100 px-5 py-4">
          <p className="text-[13.5px] text-gray-700 leading-[1.75] whitespace-pre-line">{insights.brief}</p>
        </div>
      </section>

      {/* Key Themes */}
      {insights.themes?.length > 0 && (
        <section>
          <SectionHeader label="Key Themes" />
          <div className="grid grid-cols-2 gap-3">
            {insights.themes.map((theme, i) => {
              const sentColor = theme.sentiment === 'positive' ? '#10B981' :
                                theme.sentiment === 'negative' ? '#EF4444' : '#F59E0B'
              return (
                <div key={i} className="rounded-[12px] border border-gray-100 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                    <span className="text-[13px] font-semibold text-gray-900 truncate min-w-0">{theme.name}</span>
                    <span className="text-[10px] font-mono tabular-nums text-gray-400 shrink-0">{theme.count} voices</span>
                  </div>
                  <p className="text-[12px] text-gray-500 leading-[1.5] mb-2 line-clamp-3">{theme.description}</p>
                  <span
                    className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${sentColor}10`, color: sentColor, border: `1px solid ${sentColor}20` }}
                  >
                    {theme.sentiment}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Representative Quotes */}
      {insights.quotes?.length > 0 && (
        <section>
          <SectionHeader label="Representative Quotes" />
          <div className="space-y-2.5">
            {insights.quotes.map((q, i) => {
              const voice = voices[q.idx]
              if (!voice) return null
              const rtl = isRTL(voice.text)
              const sStyle = STANCE_STYLES[voice.stance]
              return (
                <div key={i} className="rounded-[12px] border border-gray-100 px-4 py-3.5">
                  <p
                    className="text-[13px] text-gray-700 leading-[1.6] mb-2 line-clamp-4"
                    dir={rtl ? 'rtl' : 'ltr'}
                    style={rtl ? { textAlign: 'right', fontFamily: 'var(--font-noto-arabic), sans-serif' } : undefined}
                  >
                    &ldquo;{voice.text}&rdquo;
                  </p>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-medium text-gray-500 shrink-0">{formatHandle(voice.author)}</span>
                    <span className="text-[10px] text-gray-300 shrink-0">&middot;</span>
                    {sStyle && (
                      <span className="text-[10px] font-medium px-1.5 py-px rounded-full shrink-0" style={{ backgroundColor: sStyle.bg, color: sStyle.color }}>
                        {voice.stance}
                      </span>
                    )}
                    <span className="text-[10px] text-gray-400 italic ml-auto truncate min-w-0">{q.reason}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Risk Assessment */}
      {insights.risk_assessment && (
        <section>
          <SectionHeader label="Risk Assessment" />
          <div className="bg-red-50/30 rounded-[14px] border border-red-100/50 px-5 py-4">
            <p className="text-[13px] text-gray-700 leading-[1.65]">{insights.risk_assessment}</p>
          </div>
        </section>
      )}

      {/* Arabic vs English */}
      {insights.arabic_vs_english && (
        <section>
          <SectionHeader label="Cross-Language Comparison" />
          <div className="bg-gray-50/70 rounded-[14px] border border-gray-100 px-5 py-4">
            <div className="flex items-center gap-3 mb-2.5">
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-500 border border-blue-100">عربي</span>
              <span className="text-[10px] text-gray-300">vs</span>
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-200">EN</span>
            </div>
            <p className="text-[13px] text-gray-700 leading-[1.65]">{insights.arabic_vs_english}</p>
          </div>
        </section>
      )}
    </div>
  )
}

/* ─── Voices Tab ─── */

function VoicesTab({ voices, summaryMap, stanceFilter, setStanceFilter, stanceCounts, onVoiceClick, allVoices }: {
  voices: Voice[]
  summaryMap: Map<number, VoiceSummary>
  stanceFilter: string
  setStanceFilter: (s: string) => void
  stanceCounts: Record<string, number>
  onVoiceClick: (v: Voice) => void
  allVoices: Voice[]
}) {
  return (
    <div className="px-6 py-4 max-w-[960px] mx-auto w-full">
      {/* Stance filter pills */}
      <div className="flex items-center gap-1.5 mb-4">
        <button
          onClick={() => setStanceFilter('All')}
          className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
            stanceFilter === 'All' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          All {allVoices.length}
        </button>
        {Object.entries(stanceCounts).map(([stance, count]) => {
          const s = STANCE_STYLES[stance]
          return (
            <button
              key={stance}
              onClick={() => setStanceFilter(stanceFilter === stance ? 'All' : stance)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors border ${
                stanceFilter === stance ? 'ring-2 ring-offset-1 ring-gray-300' : ''
              }`}
              style={{
                backgroundColor: s?.bg || '#f3f4f6',
                color: s?.color || '#6b7280',
                borderColor: s?.border || '#e5e7eb',
              }}
            >
              {stance} {count}
            </button>
          )
        })}
      </div>

      {/* Voice list */}
      <div className="divide-y divide-gray-100">
        {voices.map((v) => {
          const globalIdx = allVoices.indexOf(v)
          const sm = summaryMap.get(globalIdx)
          const rtl = isRTL(v.text)
          const meta = PLATFORM_META[v.platform]
          const sStyle = STANCE_STYLES[v.stance] ?? STANCE_STYLES.Neutral!

          return (
            <div
              key={v.id}
              className="py-3.5 cursor-pointer hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors group"
              onClick={() => onVoiceClick(v)}
            >
              <div className="flex items-start gap-3">
                {meta && (
                  <span className="flex items-center justify-center h-7 w-7 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: meta.bg, color: meta.color }}>
                    {meta.logoKey ? <PlatformLogo platform={meta.logoKey} size={13} /> : <span className="text-[9px] font-bold">{meta.icon}</span>}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  {/* Header row */}
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[12px] font-semibold text-gray-800 truncate">{formatHandle(v.author)}</span>
                    <span className="text-[10px] text-gray-300">&middot;</span>
                    <span className="text-[10px] text-gray-400 tabular-nums shrink-0">{timeAgo(v.time)}</span>
                    {v.engagement > 0 && (
                      <>
                        <span className="text-[10px] text-gray-300">&middot;</span>
                        <span className="text-[10px] text-gray-400 tabular-nums">{v.engagement} eng</span>
                      </>
                    )}
                    {v.url && (
                      <a href={v.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                        <ExternalLink size={11} className="text-gray-400" />
                      </a>
                    )}
                  </div>

                  {/* Summary line */}
                  {sm && (
                    <div className="flex items-start gap-2 mb-1">
                      <span className="text-[11.5px] font-medium text-gray-700 leading-snug line-clamp-2">{sm.summary}</span>
                      <span
                        className="text-[9px] font-semibold px-1.5 py-px rounded-full shrink-0"
                        style={{ backgroundColor: `${getTagColor(sm.tag)}10`, color: getTagColor(sm.tag), border: `1px solid ${getTagColor(sm.tag)}25` }}
                      >
                        {sm.tag}
                      </span>
                    </div>
                  )}

                  {/* Original text */}
                  <p
                    className="text-[12px] text-gray-400 leading-[1.5] line-clamp-2"
                    dir={rtl ? 'rtl' : 'ltr'}
                    style={rtl ? { textAlign: 'right', fontFamily: 'var(--font-noto-arabic), sans-serif' } : undefined}
                  >
                    {v.text}
                  </p>

                  {/* Stance pill */}
                  <div className="mt-1.5">
                    <span
                      className="text-[10px] font-medium px-2 py-[2px] rounded-full border"
                      style={{ color: sStyle.color, backgroundColor: sStyle.bg, borderColor: sStyle.border }}
                    >
                      {v.stance}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Breakdown Tab ─── */

function BreakdownTab({ options, voices }: { options: PollOption[]; voices: Voice[] }) {
  const arabicVoices = voices.filter(v => isRTL(v.text))
  const englishVoices = voices.filter(v => !isRTL(v.text))

  const arabicStances: Record<string, number> = {}
  const englishStances: Record<string, number> = {}
  for (const v of arabicVoices) arabicStances[v.stance] = (arabicStances[v.stance] ?? 0) + 1
  for (const v of englishVoices) englishStances[v.stance] = (englishStances[v.stance] ?? 0) + 1

  const OPT_COLORS = ['#22c55e', '#eab308', '#ef4444', '#3b82f6', '#8b5cf6']

  return (
    <div className="px-6 py-5 max-w-[960px] mx-auto w-full space-y-7">
      {/* Vote Distribution */}
      <section>
        <SectionHeader label="Vote Distribution" />
        <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
          {options.map((o, i) => {
            const color = OPT_COLORS[i % OPT_COLORS.length]!
            return (
              <div key={o.id}>
                <div className="flex items-center justify-between gap-3 mb-1.5 min-w-0">
                  <span className="text-[13px] font-medium text-gray-800 truncate min-w-0">{o.name}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-gray-400 tabular-nums">{o.postCount} voices</span>
                    <span className="text-[15px] font-semibold tabular-nums" style={{ color }}>{o.percentage}%</span>
                    <DeltaBadge value={o.delta24h} />
                  </div>
                </div>
                <div className="h-[6px] bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${o.percentage}%`, backgroundColor: color }} />
                </div>
                {o.keywords.length > 0 && (
                  <div className="flex gap-1 mt-1.5">
                    {o.keywords.slice(0, 4).map(kw => (
                      <span key={kw} className="rounded-full bg-gray-50 px-2 py-0.5 text-[9px] font-medium text-gray-400 border border-gray-100">{kw}</span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Sentiment by Language */}
      <section>
        <SectionHeader label="Sentiment by Language" />
        <div className="grid grid-cols-2 gap-4">
          <StanceBreakdownCard label="عربي" badgeClass="bg-blue-50 text-blue-500 border-blue-100" count={arabicVoices.length} stances={arabicStances} />
          <StanceBreakdownCard label="EN" badgeClass="bg-gray-50 text-gray-500 border-gray-200" count={englishVoices.length} stances={englishStances} />
        </div>
      </section>

      {/* Platform Breakdown */}
      <section>
        <SectionHeader label="Platform Breakdown" />
        <div className="rounded-[12px] border border-gray-100 p-4">
          <div className="flex items-center gap-5 flex-wrap">
            {Object.entries(
              voices.reduce((acc, v) => { acc[v.platform] = (acc[v.platform] ?? 0) + 1; return acc }, {} as Record<string, number>)
            ).sort((a, b) => b[1] - a[1]).map(([plat, count]) => {
              const meta = PLATFORM_META[plat]
              const pct = Math.round((count / voices.length) * 100)
              return (
                <div key={plat} className="flex items-center gap-2.5">
                  {meta && (
                    <span className="flex items-center justify-center h-7 w-7 rounded-full" style={{ backgroundColor: meta.bg, color: meta.color }}>
                      {meta.logoKey ? <PlatformLogo platform={meta.logoKey} size={13} /> : <span className="text-[9px] font-bold">{meta.icon}</span>}
                    </span>
                  )}
                  <div>
                    <div className="text-[12px] font-semibold text-gray-800">{meta?.label || plat}</div>
                    <div className="text-[10px] text-gray-400 tabular-nums">{count} ({pct}%)</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}

function StanceBreakdownCard({ label, badgeClass, count, stances }: {
  label: string; badgeClass: string; count: number; stances: Record<string, number>
}) {
  return (
    <div className="rounded-[12px] border border-gray-100 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${badgeClass}`}>{label}</span>
        <span className="text-[12px] font-medium text-gray-600">{count} voices</span>
      </div>
      <div className="space-y-2">
        {Object.entries(stances).sort((a, b) => b[1] - a[1]).map(([stance, cnt]) => {
          const pct = count > 0 ? Math.round((cnt / count) * 100) : 0
          const s = STANCE_STYLES[stance]
          return (
            <div key={stance} className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500 w-20 shrink-0">{stance}</span>
              <div className="flex-1 h-[5px] bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: s?.color || '#6b7280' }} />
              </div>
              <span className="text-[10px] font-mono tabular-nums text-gray-400 w-8 text-right">{pct}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Sources Tab ─── */

function SourcesTab({ sources }: { sources: Source[] }) {
  if (sources.length === 0) {
    return <div className="px-6 py-16 text-center text-[13px] text-gray-400">No sources tracked for this poll.</div>
  }

  return (
    <div className="px-6 py-4 max-w-[960px] mx-auto w-full">
      <div className="rounded-[12px] border border-gray-100 overflow-hidden divide-y divide-gray-100">
        {sources.map(s => {
          let favicon: string | null = null
          try { favicon = s.url ? `https://www.google.com/s2/favicons?domain=${new URL(s.url).hostname}&sz=32` : null } catch { /* invalid URL */ }
          const stanceColor = s.stance === 'Supportive' ? '#10B981' : s.stance === 'Critical' ? '#EF4444' : '#6B7280'
          return (
            <a
              key={s.id}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50 transition-colors group"
            >
              <div className="h-8 w-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
                {favicon ? <img src={favicon} alt="" className="h-4 w-4" /> : <Newspaper size={14} className="text-gray-400" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-gray-900 leading-snug group-hover:text-gray-700 transition-colors truncate">{s.headline}</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-gray-400">{s.name}</span>
                  {s.stance && (
                    <>
                      <span className="text-gray-200 text-[10px]">&middot;</span>
                      <span className="text-[10px] font-medium" style={{ color: stanceColor }}>{s.stance}</span>
                    </>
                  )}
                  {s.publishedAt && (
                    <>
                      <span className="text-gray-200 text-[10px]">&middot;</span>
                      <span className="text-[10px] text-gray-400">{timeAgo(s.publishedAt)}</span>
                    </>
                  )}
                </div>
              </div>
              <ExternalLink size={12} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
          )
        })}
      </div>
    </div>
  )
}
