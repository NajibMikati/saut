'use client'

import { useState } from 'react'
import {
  LayoutDashboard,
  Radar,
  BarChart3,
  TrendingUp,
  Bell,
  Download,
  Key,
  ChevronDown,
  Search,
} from 'lucide-react'
import {
  SentimentBar,
  Sparkline,
  DeltaBadge,
  CategoryPill,
  VoiceCard,
  VoiceDetailSheet,
  StatsBar,
  PageHeader,
  SectionHeader,
  TimePills,
  type VoiceDetail,
} from '@/components/dashboard/ui'

/* ═══════════════════════════════════════════════════════════════
   HARDCODED DATA — XYZ News
   ═══════════════════════════════════════════════════════════════ */

const MONITORS = [
  { id: 'm1', title: 'Election Coverage', color: '#3B82F6', sentiment: 42 },
  { id: 'm2', title: 'Economic Policy', color: '#F59E0B', sentiment: 38 },
  { id: 'm3', title: 'Tech & AI', color: '#7C3AED', sentiment: 61 },
]

const STATS = {
  monitors: 3,
  polls: 15,
  voices: 4891,
  avgSentiment: 44,
  activeAlerts: 2,
}

const POLLS = [
  { id: 'p1', question: "Are Trump's tariffs helping or hurting the US economy?", category: 'Economy', voices: 1204, sentiment: 31, delta24h: -1.8, spark: [35, 34, 33, 32, 33, 32, 31, 32, 31, 30, 31, 31] },
  { id: 'p2', question: 'Is political polarization the biggest threat to democracy?', category: 'Politics', voices: 891, sentiment: 27, delta24h: -3.2, spark: [32, 31, 30, 29, 30, 28, 27, 28, 27, 26, 27, 27] },
  { id: 'p3', question: 'Will there be a viable third party in US politics by 2030?', category: 'Politics', voices: 847, sentiment: 34, delta24h: -2.1, spark: [38, 36, 35, 37, 34, 33, 34, 36, 35, 34, 33, 34] },
  { id: 'p4', question: 'Is the US immigration system beyond repair?', category: 'Politics', voices: 612, sentiment: 29, delta24h: 4.3, spark: [24, 25, 27, 26, 28, 29, 28, 29, 30, 29, 28, 29] },
  { id: 'p5', question: 'Will student loan forgiveness actually happen?', category: 'Economy', voices: 523, sentiment: 55, delta24h: 0.7, spark: [52, 53, 54, 53, 54, 55, 54, 55, 56, 55, 54, 55] },
  { id: 'p6', question: 'Should voting be mandatory in democracies?', category: 'Politics', voices: 334, sentiment: 48, delta24h: 1.1, spark: [45, 46, 47, 46, 47, 48, 47, 48, 49, 48, 47, 48] },
]

const SPARK_MAP: Record<string, number[]> = Object.fromEntries(POLLS.map(p => [p.id, p.spark]))

interface MockVoice {
  id: number
  platform: string
  author: string
  text: string
  stance: string
  engagement: number
  url: string | null
  time: string
  pollTopic: string
}

const VOICES: MockVoice[] = [
  { id: 1, platform: 'X', author: '@midwest_voter', text: "I've voted Democrat my whole life but neither party represents working people anymore. We need options.", stance: 'Critical', engagement: 847, url: null, time: new Date(Date.now() - 3 * 3600000).toISOString(), pollTopic: 'Will there be a viable third party in US politics by 2030?' },
  { id: 2, platform: 'X', author: '@phoenix_teacher', text: "Immigration reform has been 'coming soon' for 30 years. Both parties use it as a talking point and do nothing.", stance: 'Critical', engagement: 1200, url: null, time: new Date(Date.now() - 1 * 3600000).toISOString(), pollTopic: 'Is the US immigration system beyond repair?' },
  { id: 3, platform: 'Reddit', author: 'u/civics_nerd', text: "The two-party system isn't failing — people just don't show up. Turnout is the problem, not the structure.", stance: 'Supportive', engagement: 312, url: null, time: new Date(Date.now() - 5 * 3600000).toISOString(), pollTopic: 'Will there be a viable third party in US politics by 2030?' },
  { id: 4, platform: 'Reddit', author: 'u/grad_school_regret', text: "Student loans aren't the problem. The cost of education is the problem. Forgiving loans without fixing costs just kicks the can.", stance: 'Divided', engagement: 89, url: null, time: new Date(Date.now() - 2 * 3600000).toISOString(), pollTopic: 'Will student loan forgiveness actually happen?' },
]

const ALERTS = [
  { id: 'a1', type: 'velocity_spike' as const, monitor: 'Election Coverage', summary: "'US immigration' sentiment dropped 4.3 points in 6 hours", timeAgo: new Date(Date.now() - 2 * 3600000).toISOString(), status: 'active' as const },
  { id: 'a2', type: 'polarization_shift' as const, monitor: 'Election Coverage', summary: "'Third party viability' voices split 50/50 between Supportive and Critical", timeAgo: new Date(Date.now() - 8 * 3600000).toISOString(), status: 'active' as const },
]

const ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
  sentiment_flip: 'bg-blue-500',
}

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

/* ═══════════════════════════════════════════════════════════════
   MOCK SIDEBAR — exact copy of DashboardSidebar, no auth/routing
   ═══════════════════════════════════════════════════════════════ */

const NAV = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Monitors', icon: Radar },
  { label: 'All Polls', icon: BarChart3 },
  { label: 'Analytics', icon: TrendingUp },
  { label: 'Alerts', icon: Bell, badge: 2 },
]

const TOOLS = [
  { label: 'Export', icon: Download },
  { label: 'API', icon: Key },
]

function MockSidebar() {
  const activeLabel = 'Overview'
  return (
    <aside className="w-[232px] flex-shrink-0 flex flex-col py-3 text-[13px]">
      {/* Workspace dropdown */}
      <div className="px-2 mb-3">
        <button className="flex items-center gap-2.5 w-full px-2 py-2 rounded-[10px] hover:bg-stone-100/60 transition-colors cursor-pointer outline-none">
          <div className="w-7 h-7 rounded-[10px] bg-emerald-700 flex items-center justify-center shadow-sm flex-shrink-0">
            <span className="text-[10px] font-bold text-white tracking-tight">XN</span>
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="text-[13px] font-semibold text-gray-900 truncate">XYZ News</div>
            <div className="text-[10px] text-gray-400 -mt-0.5">Enterprise</div>
          </div>
          <ChevronDown size={12} className="text-gray-400 flex-shrink-0" />
        </button>
      </div>

      {/* Quick search hint */}
      <div className="px-2 mb-2">
        <button className="flex items-center gap-2 w-full px-3 py-[6px] rounded-[10px] text-[12px] text-gray-400 hover:bg-stone-100/60 transition-colors">
          <Search size={13} />
          <span className="flex-1 text-left">Search…</span>
          <kbd className="text-[10px] font-mono bg-stone-100 rounded px-1.5 py-0.5 text-gray-400 leading-none">⌘K</kbd>
        </button>
      </div>

      {/* Primary navigation */}
      <div className="px-2 space-y-0.5">
        {NAV.map((item) => {
          const active = item.label === activeLabel
          return (
            <div
              key={item.label}
              className={`flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] transition-all duration-100 cursor-pointer ${
                active
                  ? 'bg-white text-gray-900 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]'
                  : 'text-gray-500 hover:bg-stone-100/60 hover:text-gray-700'
              }`}
            >
              <item.icon
                size={15}
                strokeWidth={active ? 2 : 1.5}
                className={active ? 'text-gray-700' : 'text-gray-400'}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] font-semibold bg-red-500 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </div>
          )
        })}
      </div>

      {/* Tools */}
      <div className="mt-4 mb-2 px-4">
        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
          Tools
        </div>
      </div>
      <div className="px-2 space-y-0.5">
        {TOOLS.map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] transition-all duration-100 text-gray-500 hover:bg-stone-100/60 hover:text-gray-700 cursor-pointer"
          >
            <item.icon size={15} strokeWidth={1.5} className="text-gray-400" />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {/* Monitors */}
      <div className="mt-4 mb-2 px-4">
        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
          Monitors
        </div>
      </div>
      <div className="px-2 space-y-0.5">
        {MONITORS.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-2.5 px-3 py-[5px] rounded-[10px] text-[12px] text-gray-500 hover:bg-stone-100/60 transition-all cursor-pointer"
          >
            <span
              className="w-[7px] h-[7px] rounded-full flex-shrink-0"
              style={{ background: m.color }}
            />
            <span className="flex-1 truncate">{m.title}</span>
            <span className="text-[11px] font-mono tabular-nums text-gray-400">{m.sentiment}</span>
          </div>
        ))}
      </div>
    </aside>
  )
}

/* ═══════════════════════════════════════════════════════════════
   OVERVIEW MOCKUP — exact copy of OverviewClient + layout shell
   ═══════════════════════════════════════════════════════════════ */

export function OverviewMockup() {
  const [timeRange, setTimeRange] = useState('24h')
  const [voiceSheet, setVoiceSheet] = useState<VoiceDetail | null>(null)

  const topMovers = POLLS.slice(0, 6)
  const activeAlerts = ALERTS.filter((a) => a.status === 'active')
  const englishCount = VOICES.length

  function openVoice(v: MockVoice) {
    setVoiceSheet({
      id: String(v.id),
      platform: v.platform,
      source: v.author,
      author: v.author,
      time: timeAgo(v.time),
      fullText: v.text,
      stance: v.stance,
      sentiment: 50,
      topic: v.pollTopic,
      keywords: v.pollTopic.toLowerCase().split(/\s+/).slice(0, 3),
      replies: Math.floor(v.engagement * 0.15),
      upvotes: v.engagement,
      summary: `This voice expresses ${v.stance.toLowerCase()} sentiment toward the topic, focusing on systemic frustration with the current political structure.`,
      tag: v.stance === 'Critical' ? 'Anti-establishment' : v.stance === 'Supportive' ? 'Institutional trust' : 'Pragmatist',
    })
  }

  return (
    <div className="border rounded-xl overflow-hidden shadow-lg select-none" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Layout shell — exact copy of dashboard/layout.tsx */}
      <div className="flex overflow-hidden bg-[#FAFAF9] p-2 pl-0 gap-0" style={{ height: 580 }}>
        <MockSidebar />
        <main className="flex-1 min-w-0 bg-white rounded-[16px] overflow-hidden flex flex-col shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]">
          {/* OverviewClient content — exact copy */}
          <div className="flex flex-col h-full">
            <PageHeader title="Overview">
              <div className="flex items-center gap-3">
                <TimePills value={timeRange} onChange={setTimeRange} />
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[11px] font-medium text-gray-400">Live</span>
                </div>
              </div>
            </PageHeader>

            <StatsBar
              items={[
                { label: 'Monitors', value: STATS.monitors },
                { label: 'Polls', value: STATS.polls },
                { label: 'Voices', value: STATS.voices.toLocaleString() },
                { label: 'Avg Sentiment', value: STATS.avgSentiment },
                { label: 'Alerts', value: STATS.activeAlerts },
              ]}
            />

            <div className="flex flex-1 min-h-0">
              <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4 space-y-5">
                {activeAlerts.length > 0 && (
                  <div>
                    <SectionHeader label="Active Alerts" />
                    <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                      {activeAlerts.map((evt, i) => {
                        const isVelocity = evt.type === 'velocity_spike'
                        return (
                          <div
                            key={evt.id}
                            className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100' : ''} transition-colors ${
                              isVelocity ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                            <span className="font-medium text-gray-900">
                              {evt.type === 'velocity_spike' ? 'Velocity spike' : evt.type === 'polarization_shift' ? 'Polarization shift' : 'Sentiment flip'}
                            </span>
                            <span className="text-gray-500 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                            <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">{timeAgo(evt.timeAgo)}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <SectionHeader label="Top Movers — 24h" />
                  <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                    <table className="w-full table-fixed">
                      <thead>
                        <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                          <th className="py-2 px-4 text-left">Poll</th>
                          <th className="py-2 px-2 text-left w-[60px]">Cat</th>
                          <th className="py-2 px-2 text-center w-[50px]">Voices</th>
                          <th className="py-2 px-2 w-[100px]">Sentiment</th>
                          <th className="py-2 px-2 text-center w-[50px]">Δ 24h</th>
                          <th className="py-2 px-2 w-[56px]" />
                        </tr>
                      </thead>
                      <tbody>
                        {topMovers.map((poll) => (
                          <tr key={poll.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors cursor-pointer">
                            <td className="py-2.5 px-4"><div className="text-[13px] text-gray-900 font-medium truncate">{poll.question}</div></td>
                            <td className="py-2.5 px-2"><CategoryPill cat={poll.category} /></td>
                            <td className="py-2.5 px-2 text-center text-[12px] font-semibold text-gray-700 tabular-nums">{poll.voices}</td>
                            <td className="py-2.5 px-2"><SentimentBar value={poll.sentiment} /></td>
                            <td className="py-2.5 px-2 text-center"><DeltaBadge value={poll.delta24h} /></td>
                            <td className="py-2.5 px-2"><Sparkline data={SPARK_MAP[poll.id] ?? []} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="w-[340px] flex-shrink-0 border-l border-gray-100 flex flex-col">
                <div className="sticky top-0 px-5 py-3 bg-white/80 backdrop-blur-sm border-b border-gray-100 z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
                      Voice Feed ({VOICES.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      {englishCount > 0 && (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 border border-gray-100">
                          EN {englishCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto px-5">
                  {VOICES.map((v) => (
                    <VoiceCard
                      key={v.id}
                      voice={{
                        platform: v.platform,
                        source: v.author,
                        time: timeAgo(v.time),
                        text: v.text,
                        stance: v.stance,
                        topic: v.pollTopic,
                      }}
                      onClick={() => openVoice(v)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <VoiceDetailSheet
        voice={voiceSheet}
        open={!!voiceSheet}
        onOpenChange={(open) => { if (!open) setVoiceSheet(null) }}
      />
    </div>
  )
}
