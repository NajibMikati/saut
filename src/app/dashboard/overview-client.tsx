'use client'

import { useMemo } from 'react'
import { Radar, BarChart3, Users, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { AreaChart, SparkAreaChart, BadgeDelta } from '@tremor/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Monitor, AlertEvent } from '@/types/enterprise'
import type { MockPoll, MockVoice } from '@/lib/mock-enterprise-data'

interface OverviewStats {
  activeMonitors: number
  trackedPolls: number
  totalVoices: number
  avgSentiment: number
}

interface OverviewClientProps {
  stats: OverviewStats
  topMovers: MockPoll[]
  trendDataMap: Record<string, { date: string; sentiment: number }[]>
  monitors: Monitor[]
  alertEvents: AlertEvent[]
  voices: MockVoice[]
}

function StatCard({ title, value, icon: Icon, subtitle }: {
  title: string
  value: string | number
  icon: React.ElementType
  subtitle?: string
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </CardContent>
    </Card>
  )
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

const STANCE_COLORS: Record<string, string> = {
  Supportive: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Critical: 'bg-red-50 text-red-700 border-red-200',
  Neutral: 'bg-gray-50 text-gray-700 border-gray-200',
  Divided: 'bg-amber-50 text-amber-700 border-amber-200',
}

const PLATFORM_ICONS: Record<string, string> = {
  Reddit: '🟠',
  X: '𝕏',
  News: '📰',
  Forums: '💬',
}

export function OverviewClient({ stats, topMovers, trendDataMap, monitors, alertEvents, voices }: OverviewClientProps) {
  const monitorMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const m of monitors) map[m.id] = m.title
    return map
  }, [monitors])

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Good morning. Here&apos;s what&apos;s moving.</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your monitored topics and sentiment intelligence.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Active Monitors" value={stats.activeMonitors} icon={Radar} subtitle="Tracking across 4 platforms" />
        <StatCard title="Tracked Polls" value={stats.trackedPolls} icon={BarChart3} subtitle="Across all monitors" />
        <StatCard title="Total Voices (24h)" value={stats.totalVoices.toLocaleString()} icon={Users} subtitle="Posts analyzed" />
        <StatCard title="Avg Sentiment" value={stats.avgSentiment} icon={TrendingUp} subtitle="Across all polls" />
      </div>

      {/* Velocity Alerts */}
      {alertEvents.length > 0 && (
        <div className="space-y-3">
          {alertEvents.map((evt) => {
            const data = evt.data as Record<string, unknown> | null
            return (
              <div key={evt.id} className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-amber-900">
                      {data?.type === 'velocity_spike' ? 'Velocity spike' : 'Polarization shift'}
                    </span>
                    <span className="text-xs text-amber-600">{timeAgo(evt.triggered_at)}</span>
                  </div>
                  <p className="text-sm text-amber-800 mt-0.5">
                    &ldquo;{String(data?.monitor ?? '')}&rdquo;
                    {data?.sentiment_drop != null ? (
                      <> &mdash; Sentiment dropped {String(data.sentiment_drop)} points in {String(data.window_hours)} hours. {String(data.velocity)}× baseline</>
                    ) : null}
                    {data?.gap_change != null ? (
                      <> &mdash; Opinion splitting: {String(data.support_pct)}% support vs {String(data.oppose_pct)}% oppose. Gap widened {String(data.gap_change)} points</>
                    ) : null}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Top Movers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top Movers — 24h Sentiment Change</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40%]">Poll</TableHead>
                <TableHead>Monitor</TableHead>
                <TableHead className="text-right">Sentiment</TableHead>
                <TableHead className="text-right">24h Δ</TableHead>
                <TableHead className="text-right">Velocity</TableHead>
                <TableHead className="w-[100px]">Trend</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topMovers.map((poll) => (
                <TableRow key={poll.id}>
                  <TableCell className="font-medium text-sm">{poll.question}</TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">
                      {poll.monitor_id ? monitorMap[poll.monitor_id] ?? '—' : '—'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">{poll.sentiment}</TableCell>
                  <TableCell className="text-right">
                    <BadgeDelta
                      deltaType={poll.delta_24h > 0 ? 'increase' : poll.delta_24h < 0 ? 'decrease' : 'unchanged'}
                      size="sm"
                    >
                      {poll.delta_24h > 0 ? '+' : ''}{poll.delta_24h}
                    </BadgeDelta>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">{poll.velocity}×</TableCell>
                  <TableCell>
                    <SparkAreaChart
                      data={trendDataMap[poll.id] ?? []}
                      categories={['sentiment']}
                      index="date"
                      colors={[poll.delta_24h >= 0 ? 'emerald' : 'red']}
                      className="h-8 w-20"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Voices */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Voices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {voices.map((voice) => (
              <div key={voice.id} className="flex gap-3 pb-4 border-b last:border-0 last:pb-0">
                <div className="text-lg shrink-0 mt-0.5">{PLATFORM_ICONS[voice.platform] ?? '💬'}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{voice.platform}</span>
                    <span>·</span>
                    <span>{voice.handle}</span>
                    <span>·</span>
                    <span>{timeAgo(voice.posted_at)}</span>
                  </div>
                  <p className="text-sm mt-1 leading-relaxed">&ldquo;{voice.content}&rdquo;</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className={STANCE_COLORS[voice.stance]}>
                      {voice.stance}
                    </Badge>
                    <span className="text-xs text-muted-foreground">Topic: {voice.topic}</span>
                    <span className="text-xs text-muted-foreground">Sentiment: {voice.sentiment}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
