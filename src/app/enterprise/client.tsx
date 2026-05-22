'use client'

import { useRef, useState, useEffect, createContext, useContext } from 'react'
import { motion, useScroll, useTransform, useInView, AnimatePresence, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
  useUser,
  useOrganizationList,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'
import {
  SentimentBar, Sparkline, DeltaBadge, VelocityBadge, CategoryPill,
  VoiceCard as DashboardVoiceCard, TimePills, SectionHeader, StatsBar,
  PageHeader as DashboardPageHeader,
} from '@/components/dashboard/ui'
import {
  LayoutDashboard, Radar, BarChart3, TrendingUp, Bell, Download, Key,
  ChevronDown, Search as SearchIcon, Plus, Star, Settings, LogOut,
  FileDown, Calendar, FileText, Copy, RefreshCw, Trash2, ExternalLink,
  Users, CreditCard, X as XIcon, Pencil,
} from 'lucide-react'
import { SignalIllustration } from '@/components/illustrations/SignalIllustration'
import { AgentsIllustration } from '@/components/illustrations/AgentsIllustration'
import { VelocityIllustration } from '@/components/illustrations/VelocityIllustration'
import { cn } from '@/lib/utils'

const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const MONO = "'SF Mono', 'Fira Code', 'Fira Mono', Menlo, monospace"
const ease = [0.25, 0.1, 0.25, 1] as const

const DESIGN_WIDTH = 1440
const MockupDesktopCtx = createContext(false)

function useScreen() {
  const forceDesktop = useContext(MockupDesktopCtx)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const update = () => setWidth(window.innerWidth)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  if (forceDesktop) return { mobile: false, tablet: false, width: DESIGN_WIDTH }
  const mobile = width > 0 && width < 768
  return { mobile, tablet: width >= 768 && width < 1024, width }
}

const MOCKUP_W = 1060
// On mobile we render the mockup at this fraction of its design width
// relative to the viewport. Smaller value = more aggressive peek (right
// side is cropped/faded sooner). 0.6 ≈ Linear-style preview.
const MOBILE_PEEK_VISIBLE = 0.6

function ScaledMockup({ children }: { children: React.ReactNode }) {
  const { mobile } = useScreen()
  const containerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [cw, setCw] = useState(MOCKUP_W)
  const [ih, setIh] = useState(580)

  useEffect(() => {
    if (!mobile) return
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => { if (entries[0]) setCw(entries[0].contentRect.width) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [mobile])

  useEffect(() => {
    if (!mobile) return
    const el = innerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => { if (entries[0]) setIh(entries[0].contentRect.height) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [mobile])

  if (!mobile) return <>{children}</>

  // The mockup is rendered larger than the viewport so the right edge
  // visibly trails off. We do NOT allow horizontal scrolling — the viewport
  // is `overflow:hidden` and the right side fades out via a CSS mask.
  // Height is locked to whatever the visible portion would be at this scale.
  const scale = cw > 0 ? cw / (MOCKUP_W * MOBILE_PEEK_VISIBLE) : 1
  const scaledH = ih * scale

  // Linear-style fade: opaque for ~55% of the width, then a smooth ramp to
  // fully transparent. The mask is applied to the wrapper (not the inner
  // mockup) so the underlying transform scaling stays perfectly crisp.
  const fadeMask = 'linear-gradient(to right, #000 0%, #000 55%, rgba(0,0,0,0.6) 78%, rgba(0,0,0,0) 100%)'

  return (
    <MockupDesktopCtx.Provider value={true}>
      <div ref={containerRef} className="w-full relative">
        <div
          style={{
            height: scaledH,
            overflow: 'hidden',
            WebkitMaskImage: fadeMask,
            maskImage: fadeMask,
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
          }}
        >
          <div
            ref={innerRef}
            aria-hidden="true"
            // Mockups on mobile are decorative previews, not interactive
            // surfaces. We disable pointer events on the entire scaled
            // tree so tap targets inside the desktop-shaped mockup don't
            // confuse mobile users. Real CTAs (nav, signup, signal links,
            // CTA section) sit outside ScaledMockup and stay tappable.
            style={{
              width: MOCKUP_W,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </MockupDesktopCtx.Provider>
  )
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 28 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, ease, delay }}>
      {children}
    </motion.div>
  )
}

/* ─── Nav ─── */

function Nav() {
  const { mobile } = useScreen()
  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-xl border-b border-gray-200/60 dark:border-white/[0.06]">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between h-14" style={{ paddingLeft: mobile ? 16 : 24, paddingRight: mobile ? 16 : 24 }}>
        <div className="flex items-center" style={{ gap: 16 }}>
          <Link href="/" className="shrink-0 flex items-center">
            <Logo variant="full" />
          </Link>
          {!mobile && (
            <>
              <span className="text-gray-300 dark:text-gray-600">|</span>
              <Link href="/" className="text-[13px] text-gray-500 dark:text-gray-400 no-underline hover:text-gray-900 dark:hover:text-white transition-colors" style={{ fontFamily: FONT }}>Back to Sentiment</Link>
            </>
          )}
        </div>
        <div className="flex items-center" style={{ gap: mobile ? 8 : 12 }}>
          <SignedOut>
            <SignInButton forceRedirectUrl="/dashboard">
              <button className="text-[14px] text-gray-500 dark:text-gray-400 bg-transparent border-none cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors" style={{ fontFamily: FONT }}>Log in</button>
            </SignInButton>
            <Link href="/enterprise/contact" className="text-[14px] font-medium text-white bg-black dark:bg-white dark:text-black rounded-full px-4 py-2 no-underline hover:opacity-90 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] inline-block" style={{ fontFamily: FONT }}>Request access</Link>
          </SignedOut>
          <SignedIn>
            <Link href="/create" className="text-[14px] font-medium text-white bg-black dark:bg-white dark:text-black rounded-full px-4 py-2 no-underline hover:opacity-90 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] inline-block" style={{ fontFamily: FONT }}>Create</Link>
            <UserButton appearance={{ elements: { avatarBox: 'h-8 w-8' } }} />
          </SignedIn>
        </div>
      </div>
    </header>
  )
}

/* ─── Illustrations ─── Hand-built monochrome SVGs in
   src/components/illustrations/*. They use `currentColor` so the plate
   wrapper here decides the ink (and therefore the dark-mode behavior).
   In light mode we sit on a soft near-white plate; in dark mode we
   drop the plate entirely and let the SVGs render white on the page
   background so it never reads as "white box on black". */

function IllustrationPlate({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden rounded-[14px]',
        'bg-white dark:bg-transparent',
        'border border-black/[0.06] dark:border-0',
        'text-[#1a1a1a] dark:text-white',
      )}
    >
      {children}
    </div>
  )
}

/* ─── Hero mockup ──────────────────────────────────────────────────────
   The hero mockup is a faithful clone of the real /dashboard product —
   same sidebar chrome, same PageHeader, StatsBar, SentimentBar,
   Sparkline, VoiceCard primitives, same tables, same filter bars,
   same color palette. Clicks switch the active "view" inside the
   mockup instead of routing away, so visitors can explore Overview,
   Monitors, All Polls, Analytics and Alerts without leaving the
   landing page.

   The mockup always renders in light mode regardless of the
   surrounding page's theme — it's effectively a live screenshot of
   the real (light-only) product. */

type HeroView = 'overview' | 'monitors' | 'polls' | 'analytics' | 'alerts' | 'export' | 'api' | 'settings'

type HeroModal = null | 'workspace' | 'new-monitor' | 'new-poll' | 'new-rule'

interface MockPoll {
  id: string
  question: string
  category: string
  region: string
  sentiment: number
  voices: number
  velocity: number
  delta: number
  starred: boolean
  created: string
  status: 'active' | 'collecting'
  options: { name: string; pct: number; color: string }[]
  spark: number[]
}

interface MockMonitor {
  id: string
  title: string
  color: string
  pollCount: number
  voices: number
  sentiment: number
  delta: number
  velocity: number
  platforms: string[]
  spark: number[]
}

interface MockVoice {
  id: string
  platform: string
  source: string
  time: string
  text: string
  stance: 'Supportive' | 'Critical' | 'Neutral' | 'Divided'
  topic: string
}

interface MockAlertEvent {
  id: string
  type: 'velocity_spike' | 'polarization_shift' | 'sentiment_flip'
  monitor: string
  summary: string
  time: string
  status: 'active' | 'resolved'
}

interface MockAlertRule {
  id: string
  type: 'velocity_spike' | 'polarization_shift' | 'sentiment_flip'
  monitor: string
  threshold: string
  created: string
}

const HERO_ALERT_DOT: Record<string, string> = {
  velocity_spike: 'bg-red-500',
  polarization_shift: 'bg-amber-500',
  sentiment_flip: 'bg-blue-500',
}

const HERO_ALERT_LABEL: Record<string, string> = {
  velocity_spike: 'Velocity spike',
  polarization_shift: 'Polarization shift',
  sentiment_flip: 'Sentiment flip',
}

const HERO_MONITORS: MockMonitor[] = [
  { id: 'mon-1', title: 'AI governance & frontier policy', color: '#10B981', pollCount: 5, voices: 1432, sentiment: 62, delta: 3.2, velocity: 1.8, platforms: ['X', 'Reddit', 'News'], spark: [56, 58, 57, 59, 60, 59, 61, 60, 62, 61, 62, 62] },
  { id: 'mon-2', title: 'Climate & energy transition', color: '#8B5CF6', pollCount: 6, voices: 2207, sentiment: 49, delta: -1.9, velocity: 2.4, platforms: ['X', 'Reddit', 'Forums'], spark: [52, 51, 52, 50, 51, 49, 50, 49, 50, 49, 48, 49] },
  { id: 'mon-3', title: 'Online speech & platform policy', color: '#EF4444', pollCount: 4, voices: 1654, sentiment: 24, delta: -6.1, velocity: 3.1, platforms: ['Reddit', 'X', 'News', 'Forums'], spark: [32, 31, 30, 29, 28, 27, 26, 25, 24, 24, 23, 24] },
  { id: 'mon-4', title: 'Labor markets & automation', color: '#F59E0B', pollCount: 3, voices: 891, sentiment: 41, delta: -2.3, velocity: 1.2, platforms: ['News', 'X'], spark: [44, 43, 44, 42, 43, 42, 41, 42, 41, 41, 40, 41] },
]

const HERO_POLLS: MockPoll[] = [
  { id: 'mp-001', question: 'Should governments require safety audits for frontier AI models?', category: 'TECH', region: 'Global', sentiment: 62, voices: 1247, velocity: 1.8, delta: 3, starred: true, created: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(), status: 'active', options: [{ name: 'Yes, mandatory', pct: 48, color: '#22c55e' }, { name: 'Voluntary standards', pct: 38, color: '#eab308' }, { name: 'Oppose', pct: 14, color: '#ef4444' }], spark: [54, 55, 57, 56, 58, 60, 59, 61, 60, 62, 61, 62] },
  { id: 'mp-002', question: 'Has remote work been a net positive for the economy?', category: 'ECON', region: 'Global', sentiment: 28, voices: 2103, velocity: 2.9, delta: -14, starred: true, created: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), status: 'active', options: [{ name: 'Yes', pct: 19, color: '#22c55e' }, { name: 'Mixed', pct: 27, color: '#eab308' }, { name: 'No', pct: 54, color: '#ef4444' }], spark: [42, 40, 38, 36, 34, 32, 30, 30, 29, 28, 28, 28] },
  { id: 'mp-003', question: 'Should social media platforms be liable for algorithmic harm?', category: 'TECH', region: 'Global', sentiment: 56, voices: 1891, velocity: 1.6, delta: -3, starred: false, created: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(), status: 'active', options: [{ name: 'Yes, with carve-outs', pct: 44, color: '#22c55e' }, { name: 'Case by case', pct: 33, color: '#eab308' }, { name: 'No', pct: 23, color: '#ef4444' }], spark: [59, 58, 60, 59, 58, 57, 58, 57, 56, 57, 56, 56] },
  { id: 'mp-004', question: 'Is nuclear power essential to reaching net-zero by 2050?', category: 'CLIMATE', region: 'Global', sentiment: 31, voices: 3412, velocity: 2.2, delta: -2, starred: false, created: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(), status: 'active', options: [{ name: 'Essential', pct: 22, color: '#22c55e' }, { name: 'Helpful, not essential', pct: 31, color: '#eab308' }, { name: 'Not essential', pct: 47, color: '#ef4444' }], spark: [36, 35, 34, 33, 33, 32, 32, 31, 32, 31, 31, 31] },
  { id: 'mp-005', question: 'Should AI-generated content carry a mandatory watermark?', category: 'TECH', region: 'Global', sentiment: 64, voices: 987, velocity: 1.4, delta: 2, starred: false, created: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), status: 'active', options: [{ name: 'Yes, by law', pct: 41, color: '#22c55e' }, { name: 'Industry standard', pct: 36, color: '#eab308' }, { name: 'No mandate', pct: 23, color: '#ef4444' }], spark: [58, 59, 60, 61, 62, 63, 62, 64, 63, 64, 64, 64] },
  { id: 'mp-006', question: 'Are sovereign wealth funds being managed transparently?', category: 'ECON', region: 'Global', sentiment: 19, voices: 1654, velocity: 2.1, delta: -6, starred: false, created: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(), status: 'active', options: [{ name: 'Yes', pct: 12, color: '#22c55e' }, { name: 'Some are', pct: 22, color: '#eab308' }, { name: 'No', pct: 66, color: '#ef4444' }], spark: [28, 26, 25, 24, 22, 21, 20, 20, 19, 19, 19, 19] },
  { id: 'mp-007', question: 'Should governments cap residential rent increases?', category: 'POL', region: 'Global', sentiment: 71, voices: 823, velocity: 1.1, delta: 1, starred: false, created: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), status: 'active', options: [{ name: 'Yes, hard cap', pct: 58, color: '#22c55e' }, { name: 'Indexed to inflation', pct: 28, color: '#eab308' }, { name: 'No cap', pct: 14, color: '#ef4444' }], spark: [66, 67, 68, 69, 69, 70, 70, 71, 71, 71, 71, 71] },
  { id: 'mp-008', question: 'Is universal basic income a viable response to automation?', category: 'ECON', region: 'Global', sentiment: 58, voices: 1156, velocity: 1.3, delta: 0, starred: false, created: new Date(Date.now() - 1000 * 60 * 60 * 56).toISOString(), status: 'active', options: [{ name: 'Yes', pct: 47, color: '#22c55e' }, { name: 'Pilot first', pct: 31, color: '#eab308' }, { name: 'No', pct: 22, color: '#ef4444' }], spark: [56, 57, 58, 58, 57, 58, 58, 58, 58, 58, 58, 58] },
]

const HERO_VOICES: MockVoice[] = [
  { id: 'v-1', platform: 'X', source: '@frontier_ai', time: '12m ago', text: 'Frontier model evals before release is the absolute minimum. The industry already runs them — codifying it just makes the floor visible.', stance: 'Supportive', topic: 'Should governments require safety audits for frontier AI models?' },
  { id: 'v-2', platform: 'Reddit', source: 'u/policymatters', time: '38m ago', text: 'Mandatory pre-deployment audits without a defined methodology are just security theater. Show me the test suite first, then I will support it.', stance: 'Critical', topic: 'Should governments require safety audits for frontier AI models?' },
  { id: 'v-3', platform: 'News', source: 'The Economist Opinion', time: '1h ago', text: 'Five years on, the remote-work productivity question still has no consensus answer. The data points in every direction depending on the industry.', stance: 'Neutral', topic: 'Has remote work been a net positive for the economy?' },
  { id: 'v-4', platform: 'X', source: '@climate_realist', time: '2h ago', text: 'Every credible net-zero pathway from the IEA includes a doubling of nuclear capacity. Pretending otherwise is fantasy.', stance: 'Supportive', topic: 'Is nuclear power essential to reaching net-zero by 2050?' },
  { id: 'v-5', platform: 'Reddit', source: 'u/housing_data', time: '3h ago', text: 'Rent caps look great in year one and disastrous in year ten. Supply elasticity is what matters — caps actively suppress it.', stance: 'Critical', topic: 'Should governments cap residential rent increases?' },
  { id: 'v-6', platform: 'X', source: '@platform_policy', time: '4h ago', text: 'Section 230-style liability shields were written for 1996. The algorithmic amplification problem did not exist yet. Time to update the rules.', stance: 'Supportive', topic: 'Should social media platforms be liable for algorithmic harm?' },
  { id: 'v-7', platform: 'Forums', source: 'policyforum.org / sarah', time: '5h ago', text: 'A watermark mandate without an international standards body is just regulatory virtue signaling. Models trained outside the jurisdiction will ignore it.', stance: 'Neutral', topic: 'Should AI-generated content carry a mandatory watermark?' },
  { id: 'v-8', platform: 'Reddit', source: 'u/labor_econ', time: '7h ago', text: 'UBI pilots have produced encouraging short-term results but almost zero evidence on labor-supply effects at scale. We need a 10-year RCT, not another 2-year one.', stance: 'Divided', topic: 'Is universal basic income a viable response to automation?' },
]

const HERO_ALERT_EVENTS: MockAlertEvent[] = [
  { id: 'a-1', type: 'velocity_spike', monitor: 'Online speech & platform policy', summary: 'Voice volume up 3.1× on algorithmic-liability bill in the last 4h', time: '38m ago', status: 'active' },
  { id: 'a-2', type: 'polarization_shift', monitor: 'Climate & energy transition', summary: 'Nuclear-essential split is now 52/48 — was 71/29 last week', time: '2h ago', status: 'active' },
  { id: 'a-3', type: 'sentiment_flip', monitor: 'AI governance & frontier policy', summary: 'Watermark mandate flipped from net-critical to net-supportive (+11 pts)', time: '1d ago', status: 'resolved' },
  { id: 'a-4', type: 'velocity_spike', monitor: 'Labor markets & automation', summary: 'Voice volume up 2.4× after central-bank automation report', time: '2d ago', status: 'resolved' },
]

const HERO_ALERT_RULES: MockAlertRule[] = [
  { id: 'r-1', type: 'velocity_spike', monitor: 'Online speech & platform policy', threshold: '2.0× baseline', created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString() },
  { id: 'r-2', type: 'polarization_shift', monitor: 'Climate & energy transition', threshold: '≥10pt swing', created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 9).toISOString() },
  { id: 'r-3', type: 'sentiment_flip', monitor: 'AI governance & frontier policy', threshold: 'cross 50%', created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString() },
  { id: 'r-4', type: 'velocity_spike', monitor: 'All monitors', threshold: '2.5× baseline', created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 21).toISOString() },
]

const HERO_CATEGORY_BREAKDOWN: Record<string, number> = { TECH: 3, ECON: 3, CLIMATE: 1, POL: 1 }
const HERO_PLATFORM_BREAKDOWN: Record<string, number> = { Reddit: 18, X: 14, News: 8, Forums: 5, YouTube: 2 }
const HERO_STANCE_BREAKDOWN: Record<string, number> = { Critical: 24, Supportive: 12, Neutral: 10, Divided: 9, Mixed: 2 }

const HERO_BAR_COLORS = ['#22c55e', '#3b82f6', '#eab308', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316']

function timeAgoMock(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function HeroProductMockup() {
  const { mobile } = useScreen()
  const [activeView, setActiveView] = useState<HeroView>('overview')
  const [timeRange, setTimeRange] = useState('24h')
  const [selectedPollId, setSelectedPollId] = useState<string | null>('mp-002')
  const [pollsSearch, setPollsSearch] = useState('')
  const [pollsCat, setPollsCat] = useState('All')
  const [pollsSentRange, setPollsSentRange] = useState('All')
  const [analyticsView, setAnalyticsView] = useState<'polls' | 'voices'>('polls')
  const [alertsTab, setAlertsTab] = useState<'events' | 'rules'>('events')
  const [activeMonitorId, setActiveMonitorId] = useState<string | null>(null)
  const [modal, setModal] = useState<HeroModal>(null)
  const [starred, setStarred] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(HERO_POLLS.map((p) => [p.id, p.starred])),
  )

  const [sparkMap] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(HERO_POLLS.map((p) => [p.id, p.spark])),
  )

  const stats = {
    monitors: HERO_MONITORS.length,
    polls: HERO_POLLS.length,
    voices: HERO_POLLS.reduce((acc, p) => acc + p.voices, 0),
    avgSentiment: Math.round(HERO_POLLS.reduce((acc, p) => acc + p.sentiment, 0) / HERO_POLLS.length),
    activeAlerts: HERO_ALERT_EVENTS.filter((a) => a.status === 'active').length,
  }

  const arabicCount = HERO_VOICES.filter((v) => /[\u0600-\u06FF]/.test(v.text)).length
  const englishCount = HERO_VOICES.length - arabicCount

  const topMovers = HERO_POLLS.slice(0, 6)
  const activeAlerts = HERO_ALERT_EVENTS.filter((a) => a.status === 'active')
  const resolvedAlerts = HERO_ALERT_EVENTS.filter((a) => a.status !== 'active')

  const filteredPolls = HERO_POLLS.filter((p) => {
    if (pollsSearch && !p.question.toLowerCase().includes(pollsSearch.toLowerCase())) return false
    if (pollsCat !== 'All' && p.category !== pollsCat) return false
    if (pollsSentRange === 'Low' && p.sentiment >= 40) return false
    if (pollsSentRange === 'Mid' && (p.sentiment < 40 || p.sentiment > 70)) return false
    if (pollsSentRange === 'High' && p.sentiment <= 70) return false
    return true
  })

  const selectedPoll = HERO_POLLS.find((p) => p.id === selectedPollId) ?? null

  const sidebarNav: Array<{ label: string; view: HeroView; badge?: number; icon: React.ReactNode }> = [
    { label: 'Overview', view: 'overview', icon: <LayoutDashboard size={15} strokeWidth={1.5} /> },
    { label: 'Monitors', view: 'monitors', icon: <Radar size={15} strokeWidth={1.5} /> },
    { label: 'All Polls', view: 'polls', icon: <BarChart3 size={15} strokeWidth={1.5} /> },
    { label: 'Analytics', view: 'analytics', icon: <TrendingUp size={15} strokeWidth={1.5} /> },
    { label: 'Alerts', view: 'alerts', badge: stats.activeAlerts, icon: <Bell size={15} strokeWidth={1.5} /> },
  ]

  return (
    <div
      className="rounded-[16px] overflow-hidden border border-stone-200/60"
      style={{
        background: '#FAFAF9',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 8px 24px -8px rgba(0,0,0,0.08)',
      }}
    >
      <div className="relative" style={{ aspectRatio: mobile ? '4 / 3' : '1320 / 760' }}>
        <div className="absolute inset-0 flex">
          {/* Sidebar — pixel match of DashboardSidebar */}
          {!mobile && (
            <aside className="w-[232px] flex-shrink-0 flex flex-col py-3 text-[13px]">
              <div className="px-2 mb-3 relative">
                <button
                  type="button"
                  onClick={() => setModal(modal === 'workspace' ? null : 'workspace')}
                  className={`flex items-center gap-2.5 w-full px-2 py-2 rounded-[10px] transition-colors cursor-pointer outline-none bg-transparent border-0 text-left ${
                    modal === 'workspace' ? 'bg-stone-100/80' : 'hover:bg-stone-100/60'
                  }`}
                  aria-expanded={modal === 'workspace'}
                >
                  <div className="w-7 h-7 rounded-[10px] bg-blue-700 flex items-center justify-center shadow-sm flex-shrink-0">
                    <span className="text-[10px] font-bold text-white tracking-tight">AR</span>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="text-[13px] font-semibold text-gray-900 truncate">Atlas Research</div>
                    <div className="text-[10px] text-gray-400 -mt-0.5">Enterprise · Global</div>
                  </div>
                  <ChevronDown size={12} className="text-gray-400 flex-shrink-0" />
                </button>
                <AnimatePresence>
                  {modal === 'workspace' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97, y: -2 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, y: -2 }}
                      // Tooltips/popovers should be fast — skill: 125-200ms
                      transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                      style={{ transformOrigin: 'top center' }}
                      className="absolute left-2 right-2 top-[52px] z-30 rounded-xl shadow-lg border border-stone-200/60 bg-white p-1"
                      onMouseLeave={() => setModal(null)}
                    >
                      <button
                        type="button"
                        onClick={() => { setActiveView('settings'); setModal(null) }}
                        className="flex items-center gap-2 w-full rounded-lg text-[13px] py-2 px-3 cursor-pointer text-gray-700 hover:bg-stone-50 bg-transparent border-0 text-left transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      >
                        <Settings size={14} className="text-gray-400" />
                        Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal(null)}
                        className="flex items-center gap-2 w-full rounded-lg text-[13px] py-2 px-3 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-600 bg-transparent border-0 text-left transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      >
                        <LogOut size={14} />
                        Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="px-2 mb-2">
                <button
                  type="button"
                  onClick={() => setActiveView('polls')}
                  className="flex items-center gap-2 w-full px-3 py-[6px] rounded-[10px] text-[12px] text-gray-400 hover:bg-stone-100/60 hover:text-gray-600 transition-colors bg-transparent border-0 text-left cursor-pointer"
                >
                  <SearchIcon size={13} />
                  <span className="flex-1 text-left">Search…</span>
                  <kbd className="text-[10px] font-mono bg-stone-100 rounded px-1.5 py-0.5 text-gray-400 leading-none">⌘K</kbd>
                </button>
              </div>

              <div className="px-2 space-y-0.5">
                {sidebarNav.map((item) => {
                  const active = activeView === item.view
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveView(item.view)}
                      className={`flex items-center gap-2.5 w-full px-3 py-[7px] rounded-[10px] text-[13px] transition-[background-color,color] duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] bg-transparent border-0 cursor-pointer text-left ${
                        active
                          ? 'bg-white text-gray-900 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]'
                          : 'text-gray-500 hover:bg-stone-100/60 hover:text-gray-700'
                      }`}
                    >
                      <span className={active ? 'text-gray-700' : 'text-gray-400'}>{item.icon}</span>
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="text-[10px] font-semibold bg-red-500 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 mb-2 px-4">
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Tools</div>
              </div>
              <div className="px-2 space-y-0.5">
                {([
                  { label: 'Export', view: 'export' as HeroView, icon: <Download size={15} strokeWidth={1.5} /> },
                  { label: 'API', view: 'api' as HeroView, icon: <Key size={15} strokeWidth={1.5} /> },
                ]).map((t) => {
                  const active = activeView === t.view
                  return (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => setActiveView(t.view)}
                      className={`flex items-center gap-2.5 w-full px-3 py-[7px] rounded-[10px] text-[13px] transition-[background-color,color] duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] bg-transparent border-0 cursor-pointer text-left ${
                        active
                          ? 'bg-white text-gray-900 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]'
                          : 'text-gray-500 hover:bg-stone-100/60 hover:text-gray-700'
                      }`}
                    >
                      <span className={active ? 'text-gray-700' : 'text-gray-400'}>{t.icon}</span>
                      <span>{t.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 mb-2 px-4">
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Monitors</div>
              </div>
              <div className="px-2 space-y-0.5">
                {HERO_MONITORS.slice(0, 4).map((m) => {
                  const active = activeMonitorId === m.id && activeView === 'monitors'
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => { setActiveMonitorId(m.id); setActiveView('monitors') }}
                      className={`flex items-center gap-2.5 w-full px-3 py-[5px] rounded-[10px] text-[12px] transition-[background-color,color] duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] bg-transparent border-0 cursor-pointer text-left ${
                        active ? 'bg-stone-100/80 text-gray-900' : 'text-gray-500 hover:bg-stone-100/60'
                      }`}
                    >
                      <span className="w-[7px] h-[7px] rounded-full flex-shrink-0" style={{ background: m.color }} />
                      <span className="flex-1 truncate">{m.title}</span>
                      <span className="text-[11px] font-mono tabular-nums text-gray-400">{m.sentiment}</span>
                    </button>
                  )
                })}
              </div>
            </aside>
          )}

          {/* Main content — white card with rounded corners, same as the
              real /dashboard layout */}
          <main
            className={`flex-1 min-w-0 bg-white rounded-[16px] overflow-hidden flex flex-col ${
              mobile ? 'm-2' : 'my-2 mr-2'
            }`}
            style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.03), 0 2px 8px rgba(0,0,0,0.04)' }}
          >
            <motion.div
              key={activeView}
              // Tab nav clicked dozens of times — skill says reduce drastically for
              // frequent list nav. Drop the y-translate, just an opacity crossfade.
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col flex-1 min-h-0"
            >
              {activeView === 'overview' && (
                <HeroOverview
                  stats={stats}
                  polls={topMovers}
                  voices={HERO_VOICES.slice(0, 5)}
                  alerts={activeAlerts}
                  sparkMap={sparkMap}
                  arabicCount={arabicCount}
                  englishCount={englishCount}
                  timeRange={timeRange}
                  setTimeRange={setTimeRange}
                />
              )}
              {activeView === 'monitors' && (
                <HeroMonitorsView
                  monitors={HERO_MONITORS}
                  activeMonitorId={activeMonitorId}
                  setActiveMonitorId={setActiveMonitorId}
                  timeRange={timeRange}
                  setTimeRange={setTimeRange}
                  onNewMonitor={() => setModal('new-monitor')}
                />
              )}
              {activeView === 'polls' && (
                <HeroPollsView
                  polls={filteredPolls}
                  selected={selectedPoll}
                  setSelectedPollId={setSelectedPollId}
                  search={pollsSearch}
                  setSearch={setPollsSearch}
                  cat={pollsCat}
                  setCat={setPollsCat}
                  sentRange={pollsSentRange}
                  setSentRange={setPollsSentRange}
                  voices={HERO_VOICES.slice(0, 4)}
                  starred={starred}
                  toggleStar={(id) => setStarred((s) => ({ ...s, [id]: !s[id] }))}
                  onNewPoll={() => setModal('new-poll')}
                />
              )}
              {activeView === 'analytics' && (
                <HeroAnalyticsView
                  stats={stats}
                  polls={HERO_POLLS}
                  voices={HERO_VOICES}
                  sparkMap={sparkMap}
                  view={analyticsView}
                  setView={setAnalyticsView}
                  timeRange={timeRange}
                  setTimeRange={setTimeRange}
                />
              )}
              {activeView === 'alerts' && (
                <HeroAlertsView
                  active={activeAlerts}
                  resolved={resolvedAlerts}
                  rules={HERO_ALERT_RULES}
                  tab={alertsTab}
                  setTab={setAlertsTab}
                  timeRange={timeRange}
                  setTimeRange={setTimeRange}
                  onNewRule={() => setModal('new-rule')}
                />
              )}
              {activeView === 'export' && (
                <HeroExportView polls={HERO_POLLS.slice(0, 4).map((p) => ({ id: p.id, title: p.question }))} />
              )}
              {activeView === 'api' && <HeroApiView />}
              {activeView === 'settings' && <HeroSettingsView />}
            </motion.div>
            <AnimatePresence>
              {modal && modal !== 'workspace' && (
                <HeroCreateModal type={modal} onClose={() => setModal(null)} monitors={HERO_MONITORS} />
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  )
}

/* ─── Overview view — clone of OverviewClient layout ────────────────── */

function HeroOverview({
  stats, polls, voices, alerts, sparkMap, arabicCount, englishCount, timeRange, setTimeRange,
}: {
  stats: { monitors: number; polls: number; voices: number; avgSentiment: number; activeAlerts: number }
  polls: MockPoll[]
  voices: MockVoice[]
  alerts: MockAlertEvent[]
  sparkMap: Record<string, number[]>
  arabicCount: number
  englishCount: number
  timeRange: string
  setTimeRange: (v: string) => void
}) {
  return (
    <>
      <DashboardPageHeader title="Overview">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-[11px] font-medium text-gray-400">Live</span>
          </div>
        </div>
      </DashboardPageHeader>

      <StatsBar
        items={[
          { label: 'Monitors', value: stats.monitors },
          { label: 'Polls', value: stats.polls },
          { label: 'Voices', value: stats.voices.toLocaleString() },
          { label: 'Arabic', value: arabicCount },
          { label: 'English', value: englishCount },
          { label: 'Avg Sentiment', value: stats.avgSentiment },
        ]}
      />

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4 space-y-5">
          {alerts.length > 0 && (
            <div>
              <SectionHeader label="Active Alerts" />
              <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                {alerts.map((evt, i) => {
                  const isVelocity = evt.type === 'velocity_spike'
                  return (
                    <div
                      key={evt.id}
                      className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100' : ''} transition-colors ${
                        isVelocity ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${HERO_ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                      <span className="font-medium text-gray-900">{HERO_ALERT_LABEL[evt.type]}</span>
                      <span className="text-gray-500 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                      <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">{evt.time}</span>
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
                  {polls.map((poll) => (
                    <tr key={poll.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors cursor-pointer">
                      <td className="py-2.5 px-4"><div className="text-[13px] text-gray-900 font-medium truncate">{poll.question}</div></td>
                      <td className="py-2.5 px-2"><CategoryPill cat={poll.category} /></td>
                      <td className="py-2.5 px-2 text-center text-[12px] font-semibold text-gray-700 tabular-nums">{poll.voices.toLocaleString()}</td>
                      <td className="py-2.5 px-2"><SentimentBar value={poll.sentiment} /></td>
                      <td className="py-2.5 px-2 text-center"><DeltaBadge value={poll.delta} /></td>
                      <td className="py-2.5 px-2"><Sparkline data={sparkMap[poll.id] ?? []} /></td>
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
                Voice Feed ({voices.length})
              </span>
              <div className="flex items-center gap-1.5">
                {arabicCount > 0 && (
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-500 border border-blue-100">
                    عربي {arabicCount}
                  </span>
                )}
                {englishCount > 0 && (
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 border border-gray-100">
                    EN {englishCount}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-5">
            {voices.map((v) => (
              <DashboardVoiceCard
                key={v.id}
                voice={{
                  platform: v.platform,
                  source: v.source,
                  time: v.time,
                  text: v.text,
                  stance: v.stance,
                  topic: v.topic,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/* ─── Monitors view — clone of MonitorsClient layout ───────────────── */

function HeroMonitorsView({
  monitors, activeMonitorId, setActiveMonitorId, timeRange, setTimeRange, onNewMonitor,
}: {
  monitors: MockMonitor[]
  activeMonitorId: string | null
  setActiveMonitorId: (id: string | null) => void
  timeRange: string
  setTimeRange: (v: string) => void
  onNewMonitor: () => void
}) {
  return (
    <>
      <DashboardPageHeader title="Monitors">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <button
            type="button"
            onClick={onNewMonitor}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] cursor-pointer border-0"
          >
            <Plus size={14} />New Monitor
          </button>
        </div>
      </DashboardPageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="rounded-[12px] border border-gray-100 overflow-hidden">
          <table className="w-full table-fixed">
            <thead>
              <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                <th className="py-2 px-4 text-left w-[36px]" />
                <th className="py-2 px-2 text-left">Monitor</th>
                <th className="py-2 px-2 text-right w-[56px]">Polls</th>
                <th className="py-2 px-2 text-right w-[64px]">Voices</th>
                <th className="py-2 px-2 w-[100px]">Sentiment</th>
                <th className="py-2 px-2 text-center w-[50px]">Δ 24h</th>
                <th className="py-2 px-2 text-center w-[56px]">Vel</th>
                <th className="py-2 px-2 text-left w-[120px]">Platforms</th>
                <th className="py-2 px-2 w-[56px]" />
              </tr>
            </thead>
            <tbody>
              {monitors.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => setActiveMonitorId(m.id === activeMonitorId ? null : m.id)}
                  className={`border-b border-gray-50 last:border-0 transition-colors cursor-pointer ${
                    activeMonitorId === m.id ? 'bg-blue-50/40' : 'hover:bg-gray-50/50'
                  }`}
                >
                  <td className="py-2.5 px-4"><span className="w-[7px] h-[7px] rounded-full block" style={{ background: m.color }} /></td>
                  <td className="py-2.5 px-2"><span className="text-[13px] font-medium text-gray-900 block truncate">{m.title}</span></td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.pollCount}</td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{m.voices.toLocaleString()}</td>
                  <td className="py-2.5 px-2"><SentimentBar value={m.sentiment} /></td>
                  <td className="py-2.5 px-2 text-center"><DeltaBadge value={m.delta} /></td>
                  <td className="py-2.5 px-2 text-center"><VelocityBadge value={m.velocity} /></td>
                  <td className="py-2.5 px-2"><div className="flex gap-1 flex-wrap">{m.platforms.map((p) => <span key={p} className="px-1.5 py-0.5 rounded-full bg-gray-100 text-[10px] font-medium text-gray-500">{p}</span>)}</div></td>
                  <td className="py-2.5 px-2"><Sparkline data={m.spark} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

/* ─── All Polls view — clone of PollsClient layout ─────────────────── */

const HERO_CATS = ['All', 'GOV', 'TECH', 'ECON', 'POL', 'INFRA'] as const

function HeroPollsView({
  polls, selected, setSelectedPollId, search, setSearch, cat, setCat, sentRange, setSentRange, voices,
  starred, toggleStar, onNewPoll,
}: {
  polls: MockPoll[]
  selected: MockPoll | null
  setSelectedPollId: (id: string | null) => void
  search: string
  setSearch: (v: string) => void
  cat: string
  setCat: (v: string) => void
  sentRange: string
  setSentRange: (v: string) => void
  voices: MockVoice[]
  starred: Record<string, boolean>
  toggleStar: (id: string) => void
  onNewPoll: () => void
}) {
  const starredCount = Object.values(starred).filter(Boolean).length
  return (
    <>
      <DashboardPageHeader title="All Polls">
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-gray-400">{polls.length} poll{polls.length !== 1 ? 's' : ''} · {starredCount} starred</span>
          <button
            type="button"
            onClick={onNewPoll}
            className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-[13px] font-medium rounded-xl hover:bg-gray-800 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] cursor-pointer border-0"
          >
            <Plus size={14} />New Question
          </button>
        </div>
      </DashboardPageHeader>

      <div className="flex items-center gap-2 px-6 py-2.5 border-b border-gray-100 bg-gray-50/40 flex-wrap">
        <div className="relative flex-1 min-w-[160px] max-w-[260px]">
          <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
          <input
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 rounded-[10px] text-[13px] h-8 border border-gray-200 w-full px-2 outline-none focus:border-gray-400 transition-colors bg-white"
          />
        </div>
        <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white shrink-0">
          {HERO_CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${cat === c ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white shrink-0">
          {['All', 'Low', 'Mid', 'High'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSentRange(r)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${sentRange === r ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
            >
              {r === 'All' ? 'All' : r === 'Low' ? '0-40' : r === 'Mid' ? '40-70' : '70+'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 overflow-y-auto">
          <table className="w-full table-fixed">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                <th className="py-2 pl-5 w-[36px]" />
                <th className="py-2 px-2 text-left">Poll</th>
                <th className="py-2 px-2 text-left w-[56px]">Cat</th>
                <th className="py-2 px-2 w-[100px]">Sentiment</th>
                <th className="py-2 px-2 text-right w-[56px]">Voices</th>
                <th className="py-2 px-2 text-center w-[56px]">Vel</th>
                <th className="py-2 px-2 text-center w-[48px]">Δ</th>
                <th className="py-2 px-2 w-[56px]" />
              </tr>
            </thead>
            <tbody>
              {polls.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedPollId(p.id)}
                  className={`border-b border-gray-50 cursor-pointer transition-colors ${selected?.id === p.id ? 'bg-blue-50/40' : 'hover:bg-gray-50/50'}`}
                >
                  <td className="py-2 pl-5">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleStar(p.id) }}
                      className="bg-transparent border-0 p-0 cursor-pointer outline-none"
                    >
                      <Star className={`h-3.5 w-3.5 ${starred[p.id] ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200 hover:text-gray-400'}`} />
                    </button>
                  </td>
                  <td className="py-2 px-2"><div className="text-[13px] font-medium text-gray-900 truncate">{p.question}</div></td>
                  <td className="py-2 px-2"><CategoryPill cat={p.category} /></td>
                  <td className="py-2 px-2"><SentimentBar value={p.sentiment} /></td>
                  <td className="py-2 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                  <td className="py-2 px-2 text-center"><DeltaBadge value={p.delta} /></td>
                  <td className="py-2 px-2"><Sparkline data={p.spark} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selected && (
          <div className="w-[340px] flex-shrink-0 border-l border-gray-100 bg-gray-50/30 overflow-y-auto">
            <div className="p-5 space-y-4">
              <div>
                <h2 className="text-[13px] font-semibold text-gray-900 leading-snug">{selected.question}</h2>
                <button type="button" onClick={() => setSelectedPollId(null)} className="text-[11px] text-gray-400 hover:text-gray-600 mt-1 bg-transparent border-0 cursor-pointer p-0">
                  Close
                </button>
              </div>
              <section>
                <SectionHeader label="Properties" />
                <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[12px]">
                  <div className="flex items-center gap-1.5 min-w-0"><span className="text-gray-400 shrink-0">Category:</span><CategoryPill cat={selected.category} /></div>
                  <div className="flex items-center gap-1.5 min-w-0"><span className="text-gray-400 shrink-0">Region:</span><span className="text-gray-700 truncate">{selected.region}</span></div>
                  <div className="flex items-center gap-1.5 min-w-0"><span className="text-gray-400 shrink-0">Voices:</span><span className="text-gray-700 tabular-nums">{selected.voices.toLocaleString()}</span></div>
                  <div className="flex items-center gap-1.5 min-w-0"><span className="text-gray-400 shrink-0">Velocity:</span><VelocityBadge value={selected.velocity} /></div>
                </div>
              </section>
              <section>
                <SectionHeader label="Vote Breakdown" />
                <div className="space-y-1.5">
                  {selected.options.map((o) => (
                    <div key={o.name}>
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="text-gray-700 font-medium truncate">{o.name}</span>
                        <span className="text-gray-400 tabular-nums">{o.pct}%</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${o.pct}%`, background: o.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              <section>
                <SectionHeader label="Trend (14d)" />
                <Sparkline data={selected.spark} width={280} height={64} />
              </section>
              <section>
                <SectionHeader label={`Voices (${voices.length})`} />
                <div className="space-y-0">
                  {voices.slice(0, 3).map((v) => (
                    <DashboardVoiceCard
                      key={v.id}
                      voice={{ platform: v.platform, source: v.source, time: v.time, text: v.text, stance: v.stance, topic: selected.question }}
                    />
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/* ─── Analytics view — clone of AnalyticsClient layout ─────────────── */

function HeroAnalyticsView({
  stats, polls, voices, sparkMap, view, setView, timeRange, setTimeRange,
}: {
  stats: { polls: number; voices: number; avgSentiment: number; monitors: number }
  polls: MockPoll[]
  voices: MockVoice[]
  sparkMap: Record<string, number[]>
  view: 'polls' | 'voices'
  setView: (v: 'polls' | 'voices') => void
  timeRange: string
  setTimeRange: (v: string) => void
}) {
  const catMax = Math.max(...Object.values(HERO_CATEGORY_BREAKDOWN), 1)
  const platMax = Math.max(...Object.values(HERO_PLATFORM_BREAKDOWN), 1)
  const stanceMax = Math.max(...Object.values(HERO_STANCE_BREAKDOWN), 1)
  const sortedPolls = [...polls].sort((a, b) => b.velocity - a.velocity)

  return (
    <>
      <DashboardPageHeader title="Analytics">
        <div className="flex items-center gap-3">
          <TimePills value={timeRange} onChange={setTimeRange} />
          <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
            {(['polls', 'voices'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-colors capitalize ${view === v ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </DashboardPageHeader>

      <StatsBar
        items={[
          { label: 'Total Polls', value: stats.polls },
          { label: 'Total Voices', value: stats.voices.toLocaleString() },
          { label: 'Avg Sentiment', value: stats.avgSentiment },
          { label: 'Monitors', value: stats.monitors },
        ]}
      />

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <HeroBreakdownCard title="By Category" data={HERO_CATEGORY_BREAKDOWN} max={catMax} />
          <HeroBreakdownCard title="By Platform" data={HERO_PLATFORM_BREAKDOWN} max={platMax} />
          <HeroBreakdownCard title="By Stance" data={HERO_STANCE_BREAKDOWN} max={stanceMax} />
        </div>

        {view === 'polls' ? (
          <div>
            <SectionHeader label="Polls — Ranked by Velocity" />
            <div className="rounded-[12px] border border-gray-100 overflow-hidden">
              <table className="w-full table-fixed">
                <thead>
                  <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                    <th className="py-2 px-4 text-left">Poll</th>
                    <th className="py-2 px-2 w-[56px]">Cat</th>
                    <th className="py-2 px-2 w-[100px]">Sentiment</th>
                    <th className="py-2 px-2 text-right w-[56px]">Voices</th>
                    <th className="py-2 px-2 text-center w-[56px]">Vel</th>
                    <th className="py-2 px-2 text-center w-[48px]">Δ</th>
                    <th className="py-2 px-2 w-[56px]" />
                  </tr>
                </thead>
                <tbody>
                  {sortedPolls.map((p) => (
                    <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                      <td className="py-2.5 px-4"><div className="text-[13px] font-medium text-gray-900 truncate">{p.question}</div></td>
                      <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                      <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                      <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                      <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                      <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta} /></td>
                      <td className="py-2.5 px-2"><Sparkline data={sparkMap[p.id] ?? []} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div>
            <SectionHeader label={`All Voices (${voices.length})`} />
            <div className="grid grid-cols-2 gap-2">
              {voices.map((v) => (
                <DashboardVoiceCard
                  key={v.id}
                  voice={{ platform: v.platform, source: v.source, time: v.time, text: v.text, stance: v.stance, topic: v.topic }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function HeroBreakdownCard({ title, data, max }: { title: string; data: Record<string, number>; max: number }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  return (
    <div className="rounded-[12px] border border-gray-100 p-4 min-w-0">
      <h3 className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-3">{title}</h3>
      <div className="space-y-2">
        {entries.map(([label, count], i) => (
          <div key={label} className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium text-gray-600 w-20 shrink-0 truncate capitalize">{label}</span>
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden min-w-[40px]">
              <div className="h-full rounded-full" style={{ width: `${(count / max) * 100}%`, background: HERO_BAR_COLORS[i % HERO_BAR_COLORS.length] }} />
            </div>
            <span className="text-[10px] font-mono text-gray-400 w-8 text-right shrink-0">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Alerts view — clone of AlertsClient layout ───────────────────── */

function HeroAlertsView({
  active, resolved, rules, tab, setTab, timeRange, setTimeRange, onNewRule,
}: {
  active: MockAlertEvent[]
  resolved: MockAlertEvent[]
  rules: MockAlertRule[]
  tab: 'events' | 'rules'
  setTab: (t: 'events' | 'rules') => void
  timeRange: string
  setTimeRange: (v: string) => void
  onNewRule: () => void
}) {
  return (
    <>
      <DashboardPageHeader title="Alerts">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-0.5 rounded-full border border-gray-200 p-0.5 bg-white">
            {(['events', 'rules'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-colors capitalize ${tab === t ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <TimePills value={timeRange} onChange={setTimeRange} />
          <button
            type="button"
            onClick={onNewRule}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] cursor-pointer border-0"
          >
            <Plus size={14} />New Rule
          </button>
        </div>
      </DashboardPageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {tab === 'events' ? (
          <>
            {active.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Active ({active.length})</div>
                <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                  {active.map((evt, i) => (
                    <HeroAlertRow key={evt.id} event={evt} border={i > 0} />
                  ))}
                </div>
              </div>
            )}
            {resolved.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Resolved ({resolved.length})</div>
                <div className="rounded-[12px] border border-gray-100 overflow-hidden">
                  {resolved.map((evt, i) => (
                    <HeroAlertRow key={evt.id} event={evt} border={i > 0} dimmed />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-[12px] border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100">
                  <th className="py-2 px-4 text-left">Type</th>
                  <th className="py-2 px-2 text-left">Monitor</th>
                  <th className="py-2 px-2 text-right">Threshold</th>
                  <th className="py-2 px-2 text-right">Created</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="py-2.5 px-4 text-[13px] font-medium text-gray-900">{HERO_ALERT_LABEL[r.type]}</td>
                    <td className="py-2.5 px-2 text-[13px] text-gray-500">{r.monitor}</td>
                    <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{r.threshold}</td>
                    <td className="py-2.5 px-2 text-right text-[12px] text-gray-400">{timeAgoMock(r.created)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

function HeroAlertRow({ event, border, dimmed }: { event: MockAlertEvent; border: boolean; dimmed?: boolean }) {
  const isVelocity = event.type === 'velocity_spike'
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${border ? 'border-t border-gray-100' : ''} transition-colors ${
      dimmed ? 'opacity-50' : isVelocity ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-gray-50/50'
    }`}>
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity && !dimmed ? 'animate-pulse' : ''} ${HERO_ALERT_DOT[event.type] ?? 'bg-gray-400'}`} />
      <span className="font-medium text-gray-900">{HERO_ALERT_LABEL[event.type]}</span>
      <span className="text-gray-500 truncate flex-1">{event.monitor} — {event.summary}</span>
      <span className="text-[10px] font-mono text-gray-300 flex-shrink-0">{event.time}</span>
    </div>
  )
}

/* ─── Export view — clone of ExportClient layout ─────────────────────── */

function HeroExportView({ polls }: { polls: { id: string; title: string }[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set([polls[0]?.id, polls[1]?.id].filter(Boolean) as string[]))
  const [format, setFormat] = useState<'csv' | 'json' | 'pdf'>('csv')
  const [schedules, setSchedules] = useState([
    { id: 's1', label: 'Weekly sentiment digest', detail: 'PDF, Mondays', enabled: true },
    { id: 's2', label: 'Daily data dump', detail: 'JSON, webhook', enabled: false },
  ])

  function togglePoll(id: string) {
    setSelected((p) => {
      const n = new Set(p)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }
  function toggleAll() {
    setSelected((p) => p.size === polls.length ? new Set() : new Set(polls.map((x) => x.id)))
  }

  return (
    <div className="flex flex-col h-full">
      <DashboardPageHeader title="Export" />
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <FileDown size={14} className="text-gray-400" />
              <span className="text-[13px] font-semibold text-gray-900">Quick Export</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-gray-700">Polls</span>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-[11px] text-gray-400 hover:text-gray-600 transition-colors bg-transparent border-0 cursor-pointer"
                >
                  {selected.size === polls.length ? 'Deselect all' : 'Select all'}
                </button>
              </div>
              <div className="rounded-[10px] border border-gray-200 p-2.5 space-y-1.5">
                {polls.map((p) => {
                  const checked = selected.has(p.id)
                  return (
                    <label key={p.id} className="flex items-center gap-2.5 cursor-pointer text-[13px] text-gray-600">
                      <span
                        onClick={(e) => { e.preventDefault(); togglePoll(p.id) }}
                        className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center transition-colors ${
                          checked ? 'bg-gray-900 border-gray-900' : 'border-gray-300'
                        }`}
                      >
                        {checked && (
                          <svg width="9" height="9" viewBox="0 0 16 16" fill="none">
                            <path d="M3 8.5l3 3 7-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className="truncate">{p.title}</span>
                    </label>
                  )
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-[13px] text-gray-700">Format</span>
              <div className="flex items-center gap-0.5 rounded-[10px] border border-gray-200 p-0.5 bg-white">
                {(['csv', 'json', 'pdf'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`flex-1 py-[6px] rounded-[8px] text-[12px] font-medium uppercase transition-colors cursor-pointer border-0 ${
                      format === f ? 'bg-gray-900 text-white' : 'bg-transparent text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="w-full flex items-center justify-center gap-1.5 py-[8px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
            >
              <FileDown size={14} />
              Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''} · ` : ''}<span className="uppercase text-[10px] opacity-60">{format}</span>
            </button>
          </div>

          <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-gray-400" />
              <span className="text-[13px] font-semibold text-gray-900">Scheduled Reports</span>
            </div>
            {schedules.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-[10px] border border-gray-200 p-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-gray-900 truncate">{s.label}</p>
                  <p className="text-[11px] text-gray-400">{s.detail}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={s.enabled}
                  onClick={() => setSchedules((p) => p.map((x) => x.id === s.id ? { ...x, enabled: !x.enabled } : x))}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-0 cursor-pointer transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${s.enabled ? 'bg-blue-600' : 'bg-gray-200'}`}
                >
                  <span
                    className="block size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    style={{ transform: s.enabled ? 'translateX(18px)' : 'translateX(2px)' }}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <FileText size={14} className="text-gray-400" />
            <span className="text-[13px] font-semibold text-gray-900">PDF Report Preview</span>
          </div>
          <div className="relative mx-auto max-w-2xl rounded-[10px] border border-gray-200 bg-white overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
              <span className="text-[64px] font-bold text-red-500/[0.04] -rotate-12 tracking-widest">CONFIDENTIAL</span>
            </div>
            <div className="relative p-5 space-y-3">
              <div className="flex items-start justify-between border-b border-gray-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-[8px] bg-blue-700 flex items-center justify-center">
                      <span className="text-[9px] font-bold text-white">AR</span>
                    </div>
                    <span className="text-[13px] font-semibold text-gray-900">Saut</span>
                    <span className="text-[10px] text-gray-400 border border-gray-200 rounded-full px-2 py-0.5">Enterprise</span>
                  </div>
                  <h2 className="text-[14px] font-semibold text-gray-900 mt-2">Weekly Sentiment Report</h2>
                  <p className="text-[11px] text-gray-400">Atlas Research — Global</p>
                </div>
                <div className="text-right text-[11px] text-gray-400"><p>This week</p></div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[{ l: 'Monitors', v: '4' }, { l: 'Polls', v: '8' }, { l: 'Voices', v: '13.2k' }, { l: 'Alerts', v: '2' }].map((s) => (
                  <div key={s.l} className="rounded-[8px] border border-gray-200 p-2 text-center">
                    <p className="text-[13px] font-semibold text-gray-900 tabular-nums">{s.v}</p>
                    <p className="text-[9px] text-gray-400 uppercase tracking-[0.06em]">{s.l}</p>
                  </div>
                ))}
              </div>
              <div className="h-14 rounded-[8px] border border-gray-200 bg-gray-50 flex items-end gap-1 p-2">
                {[38, 42, 45, 40, 52, 56, 54].map((v, i) => (
                  <div key={i} className="flex-1">
                    <div className="w-full rounded-sm bg-blue-500/80" style={{ height: `${v}%` }} />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-gray-100 pt-2 text-[10px] text-gray-400">
                <span>© Saut</span>
                <span>Page 1 of 3</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── API view — clone of /dashboard/api page ────────────────────────── */

function HeroApiView() {
  const [copied, setCopied] = useState<string | null>(null)
  const [keyName, setKeyName] = useState('')

  const API_KEY = 'sk_live_****************************mK7x'
  const CURL = `curl -X GET "https://api.saut.app/v1/polls" \\
  -H "Authorization: Bearer sk_live_...mK7x" \\
  -H "Content-Type: application/json"`
  const RESP = `{
  "data": [
    {
      "id": "poll_9f2a1b3c",
      "topic": "Mandatory safety audits for frontier AI models",
      "status": "active",
      "results": [
        { "option": "Yes, mandatory",      "percentage": 48.2, "delta_24h":  1.4 },
        { "option": "Voluntary standards", "percentage": 37.6, "delta_24h": -0.6 },
        { "option": "Oppose",              "percentage": 14.2, "delta_24h": -0.8 }
      ],
      "total_posts": 1240
    }
  ]
}`

  function copy(text: string, id: string) {
    try { navigator.clipboard.writeText(text) } catch { /* sandbox */ }
    setCopied(id)
    window.setTimeout(() => setCopied(null), 1600)
  }

  return (
    <div className="flex flex-col h-full">
      <DashboardPageHeader title="API Keys">
        <button
          type="button"
          className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer bg-white"
        >
          <ExternalLink size={13} /> Docs
        </button>
      </DashboardPageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-gray-900">Your API Keys</span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">Coming soon</span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Preview — demo content only.</p>
          </div>

          <div className="rounded-[10px] border border-gray-200 p-3 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-600">Live</span>
              <span className="text-[13px] font-medium text-gray-900">Production Key</span>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-[8px] border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12px] font-mono truncate text-gray-700">
                {API_KEY}
              </code>
              <button
                type="button"
                onClick={() => copy(API_KEY, 'key')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-gray-200 bg-white text-[11px] font-medium text-gray-600 hover:bg-gray-50 transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] cursor-pointer"
              >
                <Copy size={12} />
                {copied === 'key' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex flex-wrap gap-x-5 text-[11px] text-gray-400">
              <span>Created <span className="text-gray-600">this month</span></span>
              <span>Last used <span className="text-gray-600">2 min ago</span></span>
              <span>Rate <span className="text-gray-600">Unlimited</span></span>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-gray-200 bg-white text-[11px] font-medium text-gray-600 hover:bg-gray-50 transition-colors active:scale-[0.97] cursor-pointer"
              >
                <RefreshCw size={12} />Regenerate
              </button>
              <button
                type="button"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-gray-200 bg-white text-[11px] font-medium text-red-500 hover:bg-red-50 transition-colors active:scale-[0.97] cursor-pointer"
              >
                <Trash2 size={12} />Revoke
              </button>
            </div>
          </div>

          <div className="rounded-[10px] border border-dashed border-gray-200 p-3">
            <div className="flex gap-2 items-end">
              <div className="flex-1 space-y-1">
                <span className="text-[13px] font-medium text-gray-900">Key Name</span>
                <input
                  placeholder="e.g. staging-server"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
                />
              </div>
              <button
                type="button"
                className="flex items-center gap-1.5 px-4 py-[8px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] shrink-0 cursor-pointer"
              >
                <Plus size={14} />Generate
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
          <div>
            <span className="text-[13px] font-semibold text-gray-900">Quick Test</span>
            <p className="text-[11px] text-gray-400">Try the API.</p>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Request</span>
              <button
                type="button"
                onClick={() => copy(CURL, 'curl')}
                className="text-[11px] text-gray-400 hover:text-gray-600 bg-transparent border-0 cursor-pointer transition-colors"
              >
                {copied === 'curl' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="rounded-[8px] border border-gray-200 bg-gray-50 p-3 overflow-x-auto">
              <pre className="text-[12px] font-mono text-gray-700 whitespace-pre leading-relaxed">{CURL}</pre>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Response</span>
              <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">200 OK</span>
            </div>
            <div className="rounded-[8px] border border-gray-200 bg-gray-50 p-3 overflow-x-auto max-h-48">
              <pre className="text-[12px] font-mono text-gray-700 whitespace-pre leading-relaxed">{RESP}</pre>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Operational
            </span>
            <span>Latency: 42ms</span>
            <span>Rate: 0 / ∞</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Settings view — clone of /dashboard/settings page ──────────────── */

function HeroSettingsView() {
  const [editingOrg, setEditingOrg] = useState(false)
  const [topics, setTopics] = useState([
    'AI governance & frontier policy',
    'Climate & energy transition',
    'Online speech & platform policy',
    'Labor markets & automation',
  ])
  const [newTopic, setNewTopic] = useState('')
  const [notifs, setNotifs] = useState([
    { id: 'email',    label: 'Email alerts',  desc: 'When alert rules trigger', enabled: true },
    { id: 'digest',   label: 'Weekly digest', desc: 'Summary every Monday',     enabled: true },
    { id: 'velocity', label: 'Velocity alerts', desc: 'Instant alerts for spikes', enabled: false },
  ])

  const team = [
    { email: 'kamal@atlasresearch.com',  role: 'admin' as const },
    { email: 'rania@atlasresearch.com',  role: 'viewer' as const },
  ]

  function addTopic() {
    const t = newTopic.trim()
    if (!t || topics.includes(t)) return
    setTopics((p) => [...p, t])
    setNewTopic('')
  }

  return (
    <div className="flex flex-col h-full">
      <DashboardPageHeader title="Settings" />
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-gray-900">Organization</span>
              <button
                type="button"
                onClick={() => setEditingOrg((v) => !v)}
                className="flex items-center gap-1 px-2 py-1 rounded-[8px] border border-gray-200 bg-white text-[11px] text-gray-500 hover:bg-gray-50 transition-colors active:scale-[0.97] cursor-pointer"
              >
                <Pencil size={11} />
                {editingOrg ? 'Done' : 'Edit'}
              </button>
            </div>
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="relative w-12 h-12 rounded-[12px] bg-blue-700 flex items-center justify-center overflow-hidden shadow-sm">
                <span className="text-[16px] font-bold text-white tracking-tight">AR</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-gray-900">Workspace icon</p>
                <p className="text-[11px] text-gray-400">Shown in the sidebar and reports</p>
              </div>
            </div>
            <div className="grid grid-cols-[72px_1fr] gap-y-2.5 gap-x-3 text-[13px]">
              <span className="text-gray-400">Name</span>
              {editingOrg
                ? <input defaultValue="Atlas Research" className="rounded-[10px] border border-gray-200 px-2.5 py-1 text-[13px] outline-none focus:border-gray-400 transition-colors" />
                : <span className="font-medium text-gray-900">Atlas Research</span>}
              <span className="text-gray-400">Domain</span>
              {editingOrg
                ? <input defaultValue="atlasresearch.com" className="rounded-[10px] border border-gray-200 px-2.5 py-1 text-[13px] outline-none focus:border-gray-400 transition-colors" />
                : <span className="font-medium text-gray-900">atlasresearch.com</span>}
              <span className="text-gray-400">Country</span>
              {editingOrg
                ? <input defaultValue="United Kingdom" className="rounded-[10px] border border-gray-200 px-2.5 py-1 text-[13px] outline-none focus:border-gray-400 transition-colors" />
                : <span className="font-medium text-gray-900">United Kingdom</span>}
              <span className="text-gray-400">Regions</span>
              <div className="flex gap-1.5">
                {['Global', 'EU', 'US'].map((r) => (
                  <span key={r} className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">{r}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
            <div>
              <span className="text-[13px] font-semibold text-gray-900">Tracked Topics</span>
              <p className="text-[11px] text-gray-400">{topics.length} topics monitored</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {topics.map((t) => (
                <span key={t} className="flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-medium text-gray-500">
                  {t}
                  <button
                    type="button"
                    onClick={() => setTopics((p) => p.filter((x) => x !== t))}
                    className="rounded-full p-0.5 hover:bg-gray-200 transition-colors bg-transparent border-0 cursor-pointer"
                  >
                    <XIcon size={10} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 pt-1 border-t border-gray-100">
              <input
                placeholder="New topic…"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTopic()}
                className="flex-1 rounded-[10px] border border-gray-200 px-2.5 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
              />
              <button
                type="button"
                onClick={addTopic}
                disabled={!newTopic.trim()}
                className="flex items-center gap-1 px-3 py-[6px] rounded-[10px] border border-gray-200 bg-white text-[12px] font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors active:scale-[0.97] cursor-pointer"
              >
                <Plus size={13} />Add
              </button>
            </div>
          </div>

          <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Users size={14} className="text-gray-400" />
              <span className="text-[13px] font-semibold text-gray-900">Team</span>
              <span className="text-[11px] text-gray-400">{team.length}</span>
            </div>
            {team.map((m) => (
              <div key={m.email} className="flex items-center justify-between rounded-[10px] border border-gray-200 p-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-medium text-gray-500 uppercase shrink-0">
                    {m.email[0]}
                  </div>
                  <span className="text-[13px] text-gray-900 truncate">{m.email}</span>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${m.role === 'admin' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {m.role}
                </span>
              </div>
            ))}
            <div className="pt-1 border-t border-gray-100 space-y-2">
              <span className="text-[13px] text-gray-700">Invite</span>
              <div className="flex gap-2">
                <input
                  placeholder="email@example.com"
                  type="email"
                  className="flex-1 rounded-[10px] border border-gray-200 px-2.5 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
                />
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors active:scale-[0.97] shrink-0 cursor-pointer"
                >
                  <Plus size={14} />Invite
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-[12px] border border-gray-100 p-4 space-y-1">
            <div className="flex items-center gap-2 mb-2">
              <Bell size={14} className="text-gray-400" />
              <span className="text-[13px] font-semibold text-gray-900">Notifications</span>
            </div>
            {notifs.map((n, i) => (
              <div key={n.id}>
                <div className="flex items-center justify-between py-2.5">
                  <div className="pr-3 min-w-0">
                    <p className="text-[13px] font-medium text-gray-900 truncate">{n.label}</p>
                    <p className="text-[11px] text-gray-400">{n.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={n.enabled}
                    onClick={() => setNotifs((p) => p.map((x) => x.id === n.id ? { ...x, enabled: !x.enabled } : x))}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-0 cursor-pointer transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${n.enabled ? 'bg-blue-600' : 'bg-gray-200'}`}
                  >
                    <span
                      className="block size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      style={{ transform: n.enabled ? 'translateX(18px)' : 'translateX(2px)' }}
                    />
                  </button>
                </div>
                {i < notifs.length - 1 && <div className="border-b border-gray-100" />}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard size={14} className="text-gray-400" />
            <span className="text-[13px] font-semibold text-gray-900">Billing</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-violet-50 text-violet-600 px-2.5 py-0.5 text-[10px] font-semibold">Enterprise</span>
              <span className="text-[13px] text-gray-500">Billed annually · Custom pricing</span>
            </div>
            <button
              type="button"
              className="flex items-center gap-1 px-3 py-[6px] rounded-[10px] border border-gray-200 bg-white text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors active:scale-[0.97] cursor-pointer"
            >
              <CreditCard size={13} />Manage
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Create modal — handles new-monitor / new-poll / new-rule ─────── */

function HeroCreateModal({
  type, onClose, monitors,
}: {
  type: Exclude<HeroModal, null | 'workspace'>
  onClose: () => void
  monitors: MockMonitor[]
}) {
  const title = type === 'new-monitor' ? 'Create Monitor' : type === 'new-poll' ? 'Ask the Public' : 'Create Alert Rule'
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div
      className="absolute inset-0 z-30 flex items-center justify-center px-6 py-8"
      style={{
        backgroundColor: 'rgba(15, 15, 17, 0.36)',
        backdropFilter: 'blur(2px)',
        WebkitBackdropFilter: 'blur(2px)',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.23, 1, 0.32, 1] }}
      onClick={onClose}
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
        // Asymmetric: open feels deliberate (200ms), close is snappier (140ms)
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.23, 1, 0.32, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-[16px] bg-white border border-gray-200 shadow-xl overflow-hidden"
        style={{ transformOrigin: 'center' }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-[14px] font-semibold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 transition-colors bg-transparent border-0 cursor-pointer p-1 -m-1"
            aria-label="Close"
          >
            <XIcon size={14} />
          </button>
        </div>

        <div className="px-5 pb-4 pt-1 space-y-3">
          {type === 'new-monitor' && <HeroNewMonitorForm />}
          {type === 'new-poll' && <HeroNewPollForm monitors={monitors} />}
          {type === 'new-rule' && <HeroNewRuleForm monitors={monitors} />}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-gray-100 bg-gray-50/40">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-[7px] rounded-[10px] text-[13px] font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors bg-transparent border-0 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] cursor-pointer border-0"
          >
            <Plus size={13} />
            {type === 'new-monitor' ? 'Create monitor' : type === 'new-poll' ? 'Publish' : 'Create rule'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function HeroFormLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-[12px] font-medium text-gray-700">{children}</span>
}

function HeroNewMonitorForm() {
  const [selected, setSelected] = useState<string[]>(['X', 'Reddit', 'News'])
  function toggle(p: string) {
    setSelected((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p])
  }
  return (
    <>
      <div className="space-y-1.5">
        <HeroFormLabel>Title</HeroFormLabel>
        <input
          placeholder="e.g. Generative AI in education"
          defaultValue="Generative AI in education"
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
        />
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Description</HeroFormLabel>
        <textarea
          placeholder="What should this monitor track?"
          defaultValue="Track sentiment from students, educators, and policy voices on classroom AI use, academic integrity, and personalization."
          rows={2}
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors resize-none"
        />
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Platforms</HeroFormLabel>
        <div className="flex flex-wrap gap-1.5">
          {['X', 'Reddit', 'News', 'Forums', 'YouTube'].map((p) => {
            const on = selected.includes(p)
            return (
              <button
                key={p}
                type="button"
                onClick={() => toggle(p)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors border cursor-pointer ${on ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}
              >
                {p}
              </button>
            )
          })}
        </div>
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Regions</HeroFormLabel>
        <input
          defaultValue="Global, EU, US"
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
        />
      </div>
    </>
  )
}

function HeroNewPollForm({ monitors }: { monitors: MockMonitor[] }) {
  const [options, setOptions] = useState(['Yes, mandatory', 'Voluntary standards', 'Oppose'])
  return (
    <>
      <div className="space-y-1.5">
        <HeroFormLabel>Question</HeroFormLabel>
        <textarea
          defaultValue="Should governments require safety audits for frontier AI models?"
          rows={2}
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors resize-none"
        />
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Answer options</HeroFormLabel>
        <div className="space-y-1.5">
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={o}
                onChange={(e) => setOptions((p) => p.map((x, j) => j === i ? e.target.value : x))}
                className="flex-1 rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => setOptions((p) => p.filter((_, j) => j !== i))}
                  className="text-gray-300 hover:text-gray-500 transition-colors bg-transparent border-0 cursor-pointer p-1"
                >
                  <XIcon size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOptions((p) => [...p, ''])}
          className="text-[11px] text-gray-400 hover:text-gray-600 transition-colors bg-transparent border-0 cursor-pointer"
        >
          + Add option
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <HeroFormLabel>Category</HeroFormLabel>
          <input
            defaultValue="TECH"
            className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
          />
        </div>
        <div className="space-y-1.5">
          <HeroFormLabel>Monitor</HeroFormLabel>
          <select
            defaultValue={monitors[0]?.id}
            className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors bg-white"
          >
            {monitors.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>
      </div>
    </>
  )
}

function HeroNewRuleForm({ monitors }: { monitors: MockMonitor[] }) {
  return (
    <>
      <div className="space-y-1.5">
        <HeroFormLabel>Trigger type</HeroFormLabel>
        <select
          defaultValue="velocity_spike"
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors bg-white"
        >
          <option value="velocity_spike">Velocity spike</option>
          <option value="sentiment_flip">Sentiment flip</option>
          <option value="polarization_shift">Polarization shift</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Monitor</HeroFormLabel>
        <select
          defaultValue={monitors[0]?.id}
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors bg-white"
        >
          <option value="">All monitors</option>
          {monitors.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Threshold</HeroFormLabel>
        <input
          defaultValue="2.0× baseline"
          className="w-full rounded-[10px] border border-gray-200 px-3 py-1.5 text-[13px] outline-none focus:border-gray-400 transition-colors"
        />
      </div>
      <div className="space-y-1.5">
        <HeroFormLabel>Channel</HeroFormLabel>
        <div className="flex items-center gap-0.5 rounded-[10px] border border-gray-200 p-0.5 bg-white">
          {['Email', 'Webhook', 'Both'].map((c, i) => (
            <button
              key={c}
              type="button"
              className={`flex-1 py-[6px] rounded-[8px] text-[12px] font-medium transition-colors cursor-pointer border-0 ${
                i === 0 ? 'bg-gray-900 text-white' : 'bg-transparent text-gray-500 hover:bg-gray-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function Hero() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, -50])
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97])
  const { mobile } = useScreen()
  const px = mobile ? 20 : 46

  return (
    <section ref={ref} style={{ paddingTop: mobile ? 100 : 160, paddingLeft: px, paddingRight: px }}>
      <div style={{ paddingLeft: mobile ? 0 : 30 }}>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="text-black dark:text-white" style={{ fontSize: mobile ? 40 : 64, fontWeight: 600, lineHeight: mobile ? '44px' : '64px', letterSpacing: mobile ? '-0.8px' : '-1.41px', margin: 0, fontFamily: FONT }}>
          Sentiment intelligence
          <br />
          for teams and organizations
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.1 }} style={{ marginTop: mobile ? 16 : 20, fontSize: mobile ? 14 : 15, lineHeight: '24px', letterSpacing: '-0.17px', color: '#8a8f98', maxWidth: 505, fontFamily: FONT }}>
          Measure how fast the world reacts. Built for the AI era.
        </motion.p>
      </div>

      {!mobile && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.18 }} style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -20, paddingRight: 30 }}>
          <Link href="/" className="inline-flex items-center gap-2 text-[15px] tracking-[-0.17px] text-[#8a8f98] no-underline" style={{ fontFamily: FONT }}>
            <span className="font-semibold text-black dark:text-white">New</span>
            <span className="text-gray-300 dark:text-zinc-600">·</span>
            Sentiment Velocity Engine v2 →
          </Link>
        </motion.div>
      )}

      <motion.div
        style={{ marginTop: mobile ? 32 : 60, y: mobile ? 0 : y, scale: mobile ? 1 : scale }}
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
      >
        <ScaledMockup>
          <HeroProductMockup />
        </ScaledMockup>
      </motion.div>
    </section>
  )
}

/* ─── Intro ─── */

function IntroSection() {
  const { mobile } = useScreen()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-15%' })
  const lead = 'A new kind of intelligence tool.'
  const tail = 'Built for teams that track public sentiment. AI workflows at its core.'
  const leadWords = lead.split(' ')
  const tailWords = tail.split(' ')

  return (
    <div ref={ref} style={{ padding: mobile ? '60px 20px 0' : '100px 76px 0', position: 'relative' }}>
      <div
        aria-hidden
        style={{
          position: 'absolute',
          top: mobile ? 40 : 80,
          left: mobile ? -20 : -40,
          width: mobile ? 280 : 520,
          height: mobile ? 280 : 520,
          background: 'radial-gradient(circle, rgba(37,99,235,0.08) 0%, transparent 65%)',
          filter: 'blur(40px)',
          opacity: inView ? 1 : 0,
          transition: 'opacity 1.4s ease-out',
          pointerEvents: 'none',
        }}
      />
      <h2
        className="text-black dark:text-white"
        style={{
          fontSize: mobile ? 28 : 48,
          fontWeight: 600,
          lineHeight: mobile ? '34px' : '48px',
          letterSpacing: mobile ? '-0.5px' : '-1.06px',
          fontFamily: FONT,
          margin: 0,
          position: 'relative',
        }}
      >
        {leadWords.map((w, i) => (
          <motion.span
            key={`l${i}`}
            initial={{ opacity: 0, y: 14 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: i * 0.04 }}
            style={{ display: 'inline-block', marginRight: '0.27em' }}
          >
            {w}
          </motion.span>
        ))}
        <span style={{ display: 'inline' }}>
          {' '}
          {tailWords.map((w, i) => (
            <motion.span
              key={`t${i}`}
              initial={{ opacity: 0, y: 14 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.2 + i * 0.035 }}
              style={{ display: 'inline-block', marginRight: '0.27em', color: '#8a8f98' }}
            >
              {w}
            </motion.span>
          ))}
        </span>
      </h2>
    </div>
  )
}

/* ─── Feature Cards ─── */

function FeatureCard({ label, title, description, showBorder, mobile, illustration }: { label: string; title: string; description: string; showBorder: boolean; mobile: boolean; illustration: React.ReactNode }) {
  return (
    <div
      style={{
        flex: mobile ? 'none' : 1,
        width: mobile ? 'calc(100vw - 80px)' : undefined,
        flexShrink: mobile ? 0 : undefined,
        scrollSnapAlign: mobile ? 'center' : undefined,
        borderRight: !mobile && showBorder ? '1px solid var(--border-color)' : 'none',
        paddingRight: !mobile && showBorder ? 32 : 0,
      }}
      className="group [--border-color:#E5E7EB] dark:[--border-color:rgba(255,255,255,0.06)]"
    >
      <div className="w-full" style={{ height: mobile ? 220 : 280 }}>
        {illustration}
      </div>
      <p style={{ fontSize: 11.8, lineHeight: '16.8px', color: '#8a8f98', fontFamily: MONO, textTransform: 'uppercase', opacity: 0.5, marginTop: 16, marginBottom: 0 }}>{label}</p>
      <h3 className="text-black dark:text-white" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.17px', lineHeight: '24px', fontFamily: FONT, marginTop: 4 }}>{title}</h3>
      <p style={{ fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', fontFamily: FONT, margin: 0 }}>{description}</p>
    </div>
  )
}

function FeatureCards() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div
        className={mobile ? '[&::-webkit-scrollbar]:hidden' : ''}
        style={{
          display: 'flex',
          gap: mobile ? 16 : 32,
          padding: mobile ? '40px 32px 0' : '60px 76px 0',
          ...(mobile && {
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            scrollbarWidth: 'none',
          }),
        }}
      >
        <FeatureCard
          label="SIGNAL"
          title="Built for sentiment"
          description="Designed for the institutions tracking public opinion. Governments, media, campaigns."
          showBorder
          mobile={mobile}
          illustration={
            <IllustrationPlate>
              <SignalIllustration className="absolute inset-0 w-full h-full p-8" />
            </IllustrationPlate>
          }
        />
        <FeatureCard
          label="AGENTS"
          title="Powered by AI agents"
          description="Humans and agents on the same pipeline. From sourcing voices to delivering briefings."
          showBorder
          mobile={mobile}
          illustration={
            <IllustrationPlate>
              <AgentsIllustration className="absolute inset-0 w-full h-full p-8" />
            </IllustrationPlate>
          }
        />
        <FeatureCard
          label="VELOCITY"
          title="Designed for speed"
          description="Sentiment shifts visible in hours, not after they become headlines."
          showBorder={false}
          mobile={mobile}
          illustration={
            <IllustrationPlate>
              <VelocityIllustration className="absolute inset-0 w-full h-full p-8" />
            </IllustrationPlate>
          }
        />
      </div>
    </Reveal>
  )
}

/* ─── Divider ─── */

function Divider() {
  const { mobile } = useScreen()
  return (
    <div style={{ padding: mobile ? '0 20px' : '0 46px' }}>
      <div className="bg-gradient-to-r from-transparent via-gray-200 dark:via-zinc-800 to-transparent" style={{ height: 1, marginTop: mobile ? 48 : 80 }} />
    </div>
  )
}


/* ─── Section Mockups — real dashboard components, hardcoded data ─── */

const MONITOR_POLLS = [
  { id: 'nuclear', question: 'Should nuclear energy be the backbone of clean energy?', category: 'Environment', sentiment: 52, voices: 847, velocity: 1.6, delta24h: 1.8, spark: [48,49,50,49,51,50,51,52,51,52,53,52] },
  { id: 'evs', question: 'Are EVs actually better for the environment?', category: 'Environment', sentiment: 44, voices: 612, velocity: 1.2, delta24h: -0.9, spark: [46,45,44,45,44,43,44,44,43,44,44,44] },
  { id: 'climate-late', question: 'Is it too late to prevent catastrophic climate change?', category: 'Environment', sentiment: 31, voices: 534, velocity: 1.4, delta24h: -2.3, spark: [36,35,34,33,32,32,31,31,31,31,31,31] },
  { id: 'emissions', question: 'Should developing nations be exempt from emissions targets?', category: 'Environment', sentiment: 57, voices: 357, velocity: 1.1, delta24h: 0.4, spark: [55,55,56,56,56,57,56,57,57,57,57,57] },
]

const DEMO_POLLS = [
  { id: 'ai-jobs', question: 'Will AI replace most entry-level white-collar jobs within 5 years?', category: 'Technology', sentiment: 38, voices: 1204, velocity: 2.8, delta24h: -2.1, spark: [42,41,40,39,40,38,37,38,39,38,37,38] },
  { id: 'remote', question: 'Is remote work here to stay or will offices win?', category: 'Economy', sentiment: 61, voices: 891, velocity: 1.4, delta24h: 3.4, spark: [56,57,58,59,58,60,59,60,61,60,61,61] },
  ...MONITOR_POLLS.slice(0, 2),
]

const DEMO_VOICES = [
  { platform: 'X', source: '@future_proof', time: '3h ago', text: "I work in accounting and half my tasks are already automated. Give it 3 years and entry-level roles are gone.", stance: 'Critical', topic: 'AI Jobs', engagement: 847 },
  { platform: 'Reddit', source: 'u/techoptimist', time: '5h ago', text: "Every generation panics about new technology. ATMs didn't kill bank tellers. AI will create roles we can't imagine yet.", stance: 'Supportive', topic: 'AI Jobs', engagement: 312 },
  { platform: 'X', source: '@displaced_analyst', time: '1h ago', text: "My company just laid off 40 junior analysts and replaced them with an AI pipeline. This isn't hypothetical anymore.", stance: 'Critical', topic: 'AI Jobs', engagement: 1200 },
  { platform: 'Reddit', source: 'u/labor_econ_phd', time: '8h ago', text: "AI will replace some jobs and create others. The real question is whether the transition will be managed or chaotic.", stance: 'Divided', topic: 'AI Jobs', engagement: 189 },
  { platform: 'X', source: '@dev_sarah', time: '12h ago', text: "I use AI tools daily and I'm MORE productive, not replaceable. It's a tool, not a replacement.", stance: 'Supportive', topic: 'AI Jobs', engagement: 234 },
]

// Section 02 — Voices uses the remote-work poll. Same shape as
// DEMO_VOICES (platform / handle / engagement / stance) — only the
// text and topic tag change so the mockup reads as a different debate.
const VOICES_REMOTE = [
  { platform: 'X', source: '@hybrid_skeptic', time: '2h ago', text: 'Our return-to-office mandate killed morale. Half the senior team is interviewing. The savings on real estate don\u2019t cover the recruiting bill.', stance: 'Supportive', topic: 'Remote work', engagement: 1043 },
  { platform: 'Reddit', source: 'u/manager_in_chicago', time: '6h ago', text: 'I manage a distributed team of 14 across four time zones. Output is up, attrition is half what it was. Calling people back to a desk to perform attendance theater is unserious.', stance: 'Supportive', topic: 'Remote work', engagement: 478 },
  { platform: 'X', source: '@ceo_no_filter', time: '4h ago', text: 'Office culture compounds. You cannot Slack your way into a mentor relationship. Junior employees who never come in are getting quietly skipped for promotion.', stance: 'Critical', topic: 'Remote work', engagement: 1721 },
  { platform: 'Reddit', source: 'u/labor_econ_phd', time: '10h ago', text: 'The honest answer is hybrid. Two-three days in the office captures most of the collaboration upside without the commute tax. Pure-remote and pure-office are both losing strategies.', stance: 'Divided', topic: 'Remote work', engagement: 312 },
  { platform: 'X', source: '@product_dani', time: '14h ago', text: 'I shipped more in eight months remote than in two prior years onsite. Anyone who tells you remote workers are slacking is managing wrong, not working from home wrong.', stance: 'Supportive', topic: 'Remote work', engagement: 562 },
]

const VOICE_SUMMARIES_REMOTE = [
  'Return-to-office mandate triggers senior-team attrition',
  'Distributed team manager reports output up, attrition down',
  'Concern about junior career progression in fully-remote teams',
  'Hybrid as the pragmatic equilibrium between extremes',
  'Personal productivity gains from sustained remote setup',
]

// All enterprise mockup wrappers use the same elevated-surface tokens
// as the real product's poll card (`bg-bg-secondary` / `border-border`).
// The page background uses `bg-bg`, so mockups read as distinct panels
// in both light and dark mode — see the colour audit at the top of
// docs/enterprise-color-audit.md for details.
function MockupFrame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[12px] overflow-hidden bg-bg-secondary border border-border ${className}`} style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      {children}
    </div>
  )
}

/* All section mockups share the hero frame's aspect ratio so tab
   swaps never resize the surface, and the frames feel continuous
   with the hero. Content overflows to a contained scroll. */
function SnippetShell({ children }: { children: React.ReactNode }) {
  const { mobile } = useScreen()
  return (
    <div className="flex flex-col w-full" style={{ aspectRatio: mobile ? '4 / 3' : '1320 / 760' }}>
      {children}
    </div>
  )
}

/* Interactive Atlas Research extension of /dashboard/monitors/[id].
   Tabs swap content within the mockup; nothing navigates out. */
function MonitorSnippet() {
  const { mobile } = useScreen()
  const [timeRange, setTimeRange] = useState('30d')
  const [tab, setTab] = useState<'polls' | 'voices' | 'sources' | 'insights'>('polls')
  const [selectedPoll, setSelectedPoll] = useState<string | null>(null)
  const monitorVoices = DEMO_VOICES.slice(0, 3)
  const totalVoices = MONITOR_POLLS.reduce((s, p) => s + p.voices, 0)
  const avgSent = Math.round(MONITOR_POLLS.reduce((s, p) => s + p.sentiment, 0) / MONITOR_POLLS.length)
  const reduceMotion = useReducedMotion()

  const TAB_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1]

  return (
    <MockupFrame>
      <SnippetShell>
        <div className="shrink-0 flex items-center gap-3 px-6 py-3.5 bg-bg-secondary/80 backdrop-blur-sm border-b border-border min-w-0">
          {/* cosmetic back arrow — non-functional by design (mockup) */}
          <span aria-hidden="true" className="text-gray-300 dark:text-gray-600 shrink-0">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
          </span>
          <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: '#14B8A6' }} />
          <span className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Climate & energy transition</span>
          {!mobile && <span className="text-[12px] text-gray-400 truncate min-w-0">Tracking debate across nuclear, EVs, emissions targets, and reform progress</span>}
          <div className="ml-auto shrink-0"><TimePills value={timeRange} onChange={setTimeRange} /></div>
        </div>

        <div className={`shrink-0 grid ${mobile ? 'grid-cols-2' : 'grid-cols-4'} gap-3 px-6 py-3`}>
          {[
            { l: 'Polls Tracked', v: String(MONITOR_POLLS.length) },
            { l: 'Total Voices', v: totalVoices.toLocaleString() },
            { l: 'Avg Sentiment', v: String(avgSent) },
            { l: 'Sources', v: '4 Platforms' },
          ].map(s => (
            <div key={s.l} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3 min-w-0">
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">{s.l}</div>
              <div className="text-[18px] font-semibold text-gray-900 dark:text-gray-100 mt-0.5 truncate">{s.v}</div>
            </div>
          ))}
        </div>

        {/* Tab strip — clickable, swaps the main pane below */}
        <div className="shrink-0 flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {(['polls', 'voices', 'sources', 'insights'] as const).map((t) => {
            const active = tab === t
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`relative flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer bg-transparent active:scale-[0.97] capitalize ${
                  active
                    ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                {t}
                {t === 'polls' && <span className="text-[10px] text-gray-400">({MONITOR_POLLS.length})</span>}
                {t === 'voices' && <span className="text-[10px] text-gray-400">({monitorVoices.length})</span>}
              </button>
            )
          })}
        </div>

        <div className="flex flex-1 min-h-0">
          <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: TAB_EASE }}
                className="space-y-5"
              >
                {tab === 'polls' && (
                  <div>
                    <SectionHeader label="Tracked Polls" />
                    <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                      <table className="w-full table-fixed">
                        <thead>
                          <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                            <th className="py-2 px-4 text-left">Poll</th>
                            <th className="py-2 px-2 w-[56px]">Cat</th>
                            <th className="py-2 px-2 w-[80px]">Sentiment</th>
                            <th className="py-2 px-2 text-right w-[56px]">Voices</th>
                            <th className="py-2 px-2 text-center w-[48px]">Vel</th>
                            <th className="py-2 px-2 text-center w-[44px]">Δ</th>
                            <th className="py-2 px-2 w-[48px]" />
                          </tr>
                        </thead>
                        <tbody>
                          {MONITOR_POLLS.map(p => (
                            <tr
                              key={p.id}
                              onClick={() => setSelectedPoll(selectedPoll === p.id ? null : p.id)}
                              className={`border-b border-gray-50 dark:border-zinc-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-[background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer ${
                                selectedPoll === p.id ? 'bg-blue-50/40 dark:bg-blue-950/20 ring-1 ring-inset ring-blue-200/50 dark:ring-blue-800/30' : ''
                              }`}
                            >
                              <td className="py-2.5 px-4"><div className="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">{p.question}</div></td>
                              <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                              <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                              <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                              <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                              <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                              <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {tab === 'voices' && (
                  <div>
                    <SectionHeader label="All Voices" />
                    <div className="space-y-0 divide-y divide-gray-100 dark:divide-zinc-800 rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                      {[...DEMO_VOICES, ...DEMO_VOICES.slice(0, 2)].slice(0, 7).map((v, i) => (
                        <DashboardVoiceCard
                          key={i}
                          voice={{ platform: v.platform, source: v.source, time: v.time, text: v.text, stance: v.stance, topic: v.topic }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {tab === 'sources' && (
                  <div>
                    <SectionHeader label="Platform breakdown" />
                    <div className="space-y-3">
                      {[
                        { name: 'X',       voices: 1240, pct: 53, color: '#0f172a', usesLogo: true  },
                        { name: 'Reddit',  voices: 612,  pct: 26, color: '#FF4500', usesLogo: true  },
                        { name: 'News',    voices: 332,  pct: 14, color: '#2563EB', usesLogo: false },
                        { name: 'Forums',  voices: 166,  pct:  7, color: '#8B5CF6', usesLogo: false },
                      ].map(p => (
                        <div key={p.name} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2.5">
                              {p.usesLogo ? (
                                <PlatformAvatar platform={p.name} size={22} />
                              ) : (
                                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0" style={{ background: p.color }}>{p.name[0]}</span>
                              )}
                              <span className="text-[13px] font-medium text-gray-900 dark:text-gray-100">{p.name}</span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-gray-400 tabular-nums">
                              <span>{p.voices.toLocaleString()} voices</span>
                              <span className="font-semibold text-gray-700 dark:text-gray-300">{p.pct}%</span>
                            </div>
                          </div>
                          <div className="h-1.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ background: p.color }}
                              initial={reduceMotion ? { width: `${p.pct}%` } : { width: 0 }}
                              animate={{ width: `${p.pct}%` }}
                              transition={{ duration: 0.45, ease: TAB_EASE }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === 'insights' && (
                  <div className="space-y-5">
                    <div>
                      <SectionHeader label="Intelligence brief" />
                      <div className="rounded-[14px] bg-gray-50/70 dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800 px-5 py-4">
                        <p className="text-[13.5px] text-gray-700 dark:text-gray-300 leading-[1.75]">
                          The climate &amp; energy monitor is split: nuclear support continues to rise on energy-security framing, while cost concerns dominate the critical column. EV sentiment has softened modestly as battery-supply-chain narratives gain ground.
                        </p>
                      </div>
                    </div>
                    <div>
                      <SectionHeader label="Movers (last 7 days)" />
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Nuclear baseload',   delta: 3.2, color: '#22C55E' },
                          { label: 'EV supply chain',    delta: -1.8, color: '#EF4444' },
                          { label: 'Emissions targets',  delta: 0.4, color: '#94A3B8' },
                          { label: 'Climate finance',    delta: 2.1, color: '#22C55E' },
                        ].map((m) => (
                          <div key={m.label} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3 flex items-center justify-between">
                            <span className="text-[12.5px] text-gray-700 dark:text-gray-300">{m.label}</span>
                            <span className="text-[12px] font-semibold tabular-nums" style={{ color: m.color }}>{m.delta > 0 ? '+' : ''}{m.delta.toFixed(1)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {!mobile && (
            <div className="w-[340px] flex-shrink-0 border-l border-gray-100 dark:border-zinc-800 flex flex-col">
              <div className="sticky top-0 px-5 py-3 bg-bg-secondary/80 backdrop-blur-sm border-b border-border z-10">
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Recent Voices ({monitorVoices.length})</span>
              </div>
              <div className="flex-1 overflow-y-auto px-5">
                {monitorVoices.map((v, i) => (
                  <DashboardVoiceCard key={i} voice={{ platform: v.platform, source: v.source, time: v.time, text: v.text, stance: v.stance, topic: v.topic }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </SnippetShell>
    </MockupFrame>
  )
}

const PLATFORM_META: Record<string, { label: string; bg: string; color: string }> = {
  X:      { label: 'X',      bg: '#000000', color: '#FFFFFF' },
  Reddit: { label: 'Reddit', bg: '#FF4500', color: '#FFFFFF' },
}

/* Real platform marks. The X mark is the post-2023 logo; the Reddit
   mark is the simplified Snoo silhouette. Both render in currentColor
   so they inherit the surrounding token. */
function PlatformLogo({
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

/* Avatar-shaped chip that hosts a real platform logo. Mirrors what the
   real product shows in the voice feed sidebar (square mark in the
   brand colour). */
function PlatformAvatar({
  platform,
  size = 28,
  className = '',
}: {
  platform: string
  size?: number
  className?: string
}) {
  const meta = PLATFORM_META[platform]
  if (!meta) return null
  const logoSize = Math.round(size * 0.46)
  return (
    <span
      className={`flex items-center justify-center rounded-full shrink-0 ${className}`}
      style={{ backgroundColor: meta.bg, color: meta.color, width: size, height: size }}
      aria-label={meta.label}
    >
      <PlatformLogo platform={platform} size={logoSize} />
    </span>
  )
}

const STANCE_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  Critical: { color: '#EF4444', bg: 'rgba(239,68,68,0.06)', border: 'rgba(239,68,68,0.15)' },
  Supportive: { color: '#2563EB', bg: 'rgba(37,99,235,0.06)', border: 'rgba(37,99,235,0.18)' },
  Neutral: { color: '#6B7280', bg: 'rgba(107,114,128,0.06)', border: 'rgba(107,114,128,0.15)' },
  Divided: { color: '#F59E0B', bg: 'rgba(245,158,11,0.06)', border: 'rgba(245,158,11,0.15)' },
}

/* Interactive Atlas Research extension of /dashboard/polls/[id].
   The tab strip (Insights / Voices / Breakdown / Sources) is fully
   functional — content swaps in place. Stance pills filter voices.
   Clicking a voice updates the floating detail panel on desktop. */
function VoicesSnippet() {
  const [stanceFilter, setStanceFilter] = useState('All')
  const [selected, setSelected] = useState(0)
  const [tab, setTab] = useState<'insights' | 'voices' | 'breakdown' | 'sources'>('voices')
  const reduceMotion = useReducedMotion()
  // Section 02 leads with the remote-work poll so each numbered section
  // demos a different debate (Section 01 = AI jobs, 02 = remote work,
  // 03 = nuclear energy, 04 = mixed alerts, 05 = export picker).
  const voices = VOICES_REMOTE
  const summaries = VOICE_SUMMARIES_REMOTE
  const leadPoll = DEMO_POLLS.find(p => p.id === 'remote') ?? DEMO_POLLS[1]!
  const stanceCounts: Record<string, number> = {}
  for (const v of voices) stanceCounts[v.stance] = (stanceCounts[v.stance] ?? 0) + 1
  const filtered = stanceFilter === 'All' ? voices : voices.filter(v => v.stance === stanceFilter)
  const sel = voices[selected]!

  const TAB_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1]

  return (
    <div className="relative">
      <MockupFrame>
        <SnippetShell>
        <div className="shrink-0 px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center gap-3 mb-2.5">
            <span aria-hidden="true" className="text-gray-300 dark:text-gray-600 shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
            <CategoryPill cat={leadPoll.category} />
            <span className="text-[11px] text-gray-400">Global</span>
          </div>
          <h1 className="text-[16px] font-semibold text-gray-900 dark:text-gray-100 leading-snug mb-3 max-w-[960px]">{leadPoll.question}</h1>
          <div className="flex items-center gap-x-2.5 gap-y-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px]"><span className="font-medium text-gray-400 uppercase tracking-wide">Voices</span><span className="font-semibold text-gray-700 dark:text-gray-300 tabular-nums">{voices.length}</span></div>
            <span className="w-px h-4 bg-gray-200 dark:bg-zinc-700" />
            {Object.entries(stanceCounts).map(([stance, count]) => {
              const s = STANCE_STYLES[stance]!
              return <span key={stance} className="text-[11px] font-medium px-2.5 py-0.5 rounded-full" style={{ backgroundColor: s.bg, color: s.color, border: `1px solid ${s.border}` }}>{stance} {count}</span>
            })}
          </div>
        </div>
        {/* Tab strip — clickable, swaps the content below. */}
        <div className="shrink-0 flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {(['insights', 'voices', 'breakdown', 'sources'] as const).map((t) => {
            const active = tab === t
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer bg-transparent active:scale-[0.97] capitalize ${
                  active
                    ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                {t}
                {t === 'voices' && <span className="text-[10px] text-gray-400 ml-0.5">({voices.length})</span>}
              </button>
            )
          })}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: TAB_EASE }}
            className="px-6 py-4 max-w-[960px] mx-auto w-full"
          >
            {tab === 'voices' && (
              <>
                <div className="flex items-center gap-1.5 mb-4 flex-wrap">
                  <button onClick={() => setStanceFilter('All')} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] ${stanceFilter === 'All' ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-zinc-700'}`}>All {voices.length}</button>
                  {Object.entries(stanceCounts).map(([stance, count]) => {
                    const s = STANCE_STYLES[stance]!
                    return <button key={stance} onClick={() => setStanceFilter(stanceFilter === stance ? 'All' : stance)} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] border ${stanceFilter === stance ? 'ring-2 ring-offset-1 ring-gray-300 dark:ring-zinc-600' : ''}`} style={{ backgroundColor: s.bg, color: s.color, borderColor: s.border }}>{stance} {count}</button>
                  })}
                </div>
                <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                  {filtered.map((v, i) => {
                    const sStyle = STANCE_STYLES[v.stance] ?? STANCE_STYLES.Neutral!
                    const globalIdx = voices.indexOf(v)
                    const sm = summaries[globalIdx]
                    return (
                      <div key={i} onClick={() => setSelected(globalIdx)} className={`py-3.5 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 -mx-2 px-2 rounded-lg transition-[background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group ${globalIdx === selected ? 'bg-gray-50/60 dark:bg-zinc-800/40' : ''}`}>
                        <div className="flex items-start gap-3">
                          <PlatformAvatar platform={v.platform} size={28} className="mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              <span className="text-[12px] font-semibold text-gray-800 dark:text-gray-200 truncate">{v.source}</span>
                              <span className="text-[10px] text-gray-300 dark:text-gray-600">&middot;</span>
                              <span className="text-[10px] text-gray-400 tabular-nums shrink-0">{v.time}</span>
                              {v.engagement > 0 && <><span className="text-[10px] text-gray-300 dark:text-gray-600">&middot;</span><span className="text-[10px] text-gray-400 tabular-nums">{v.engagement.toLocaleString()} eng</span></>}
                            </div>
                            {sm && <div className="flex items-start gap-2 mb-1"><span className="text-[11.5px] font-medium text-gray-700 dark:text-gray-300 leading-snug line-clamp-2">{sm}</span></div>}
                            <p className="text-[12px] text-gray-400 leading-[1.5] line-clamp-2">{v.text}</p>
                            <div className="mt-1.5"><span className="text-[10px] font-medium px-2 py-[2px] rounded-full border" style={{ color: sStyle.color, backgroundColor: sStyle.bg, borderColor: sStyle.border }}>{v.stance}</span></div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {tab === 'insights' && (
              <div className="space-y-5">
                <SectionHeader label="Intelligence brief" />
                <div className="rounded-[14px] bg-gray-50/70 dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800 px-5 py-4">
                  <p className="text-[13.5px] text-gray-700 dark:text-gray-300 leading-[1.75]">
                    Remote-work discourse remains majority-supportive but the gap is closing. Senior managers driving return-to-office mandates have shifted the conversation toward junior career progression; hybrid is emerging as the pragmatic equilibrium most threads converge on.
                  </p>
                </div>
                <SectionHeader label="What changed in the last 24h" />
                <ul className="space-y-2 text-[13px] text-gray-700 dark:text-gray-300">
                  <li className="flex gap-2"><span className="text-gray-400">·</span>Supportive +3.4 — driven by manager-of-distributed-team threads.</li>
                  <li className="flex gap-2"><span className="text-gray-400">·</span>Critical −1.1 — fewer attendance-mandate news cycles this week.</li>
                  <li className="flex gap-2"><span className="text-gray-400">·</span>Divided +0.7 — &ldquo;hybrid is the answer&rdquo; framing gaining share.</li>
                </ul>
              </div>
            )}

            {tab === 'breakdown' && (
              <div className="space-y-4">
                <SectionHeader label="Stance distribution" />
                <div className="rounded-[14px] border border-gray-100 dark:border-zinc-800 p-5 space-y-3">
                  {Object.entries(stanceCounts).map(([stance, count]) => {
                    const s = STANCE_STYLES[stance]!
                    const pct = Math.round((count / voices.length) * 100)
                    return (
                      <div key={stance}>
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="font-medium" style={{ color: s.color }}>{stance}</span>
                          <span className="text-gray-400 tabular-nums">{count} · {pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: s.color }}
                            initial={reduceMotion ? { width: `${pct}%` } : { width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.45, ease: TAB_EASE }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {tab === 'sources' && (
              <div className="space-y-3">
                <SectionHeader label="Where this conversation is happening" />
                {[
                  { name: 'X',         voices: 412, top: '@ceo_no_filter',         color: '#000000', usesLogo: true  },
                  { name: 'Reddit',    voices: 268, top: 'u/manager_in_chicago',   color: '#FF4500', usesLogo: true  },
                  { name: 'News',      voices: 122, top: 'Bloomberg',              color: '#2563EB', usesLogo: false },
                  { name: 'Substack',  voices:  89, top: '@noahpinion',            color: '#FF6719', usesLogo: false },
                ].map(p => (
                  <div key={p.name} className="flex items-center justify-between rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      {p.usesLogo ? (
                        <PlatformAvatar platform={p.name} size={22} />
                      ) : (
                        <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0" style={{ background: p.color }}>{p.name[0]}</span>
                      )}
                      <span className="text-[13px] font-medium text-gray-900 dark:text-gray-100">{p.name}</span>
                      <span className="text-[11px] text-gray-400">· top: {p.top}</span>
                    </div>
                    <span className="text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()} voices</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        </div>
        </SnippetShell>
      </MockupFrame>
      <AnimatePresence>
        {tab === 'voices' && (
          <motion.div
            key={`voice-detail-${selected}`}
            initial={reduceMotion ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="absolute top-12 -right-4 sm:right-[-40px] w-[320px] sm:w-[400px] rounded-[12px] bg-bg-secondary border border-border overflow-hidden z-10 hidden lg:block"
            style={{ boxShadow: '0 8px 30px -4px rgba(0,0,0,0.1), 0 2px 6px rgba(0,0,0,0.04)' }}
          >
            <div className="px-5 pt-5 pb-3 border-b border-gray-100 dark:border-zinc-800"><div className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">Voice Detail</div></div>
            <div className="px-5 py-4 space-y-4">
              <div className="flex items-center gap-2 text-[12px]">
                <PlatformAvatar platform={sel.platform} size={22} />
                <span className="font-semibold text-gray-800 dark:text-gray-200">{sel.platform}</span>
                <span className="text-gray-300 dark:text-gray-600">&middot;</span>
                <span className="text-gray-500 dark:text-gray-400 truncate">{sel.source}</span>
                <span className="ml-auto text-[10px] font-mono text-gray-300 dark:text-gray-500">{sel.time}</span>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-zinc-700 p-4">
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">What this voice is saying</div>
                <p className="text-[13px] text-gray-800 dark:text-gray-200 leading-[1.6] font-medium">{summaries[selected]}</p>
                <div className="flex items-center gap-2 mt-3"><span className="text-[10px] font-medium px-2 py-[2px] rounded-full border" style={{ color: STANCE_STYLES[sel.stance]?.color, backgroundColor: STANCE_STYLES[sel.stance]?.bg, borderColor: STANCE_STYLES[sel.stance]?.border }}>{sel.stance}</span></div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">Original Post</div>
                <p className="text-[12.5px] text-gray-600 dark:text-gray-300 leading-[1.65] bg-gray-50 dark:bg-zinc-900 rounded-xl p-4 border border-gray-100 dark:border-zinc-800">&ldquo;{sel.text}&rdquo;</p>
              </div>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">Classification</div>
              <div className="rounded-xl border border-gray-100 dark:border-zinc-800 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Stance</span><span className="px-2 py-[2px] rounded-full text-[10px] font-medium border" style={{ color: STANCE_STYLES[sel.stance]?.color, backgroundColor: STANCE_STYLES[sel.stance]?.bg, borderColor: STANCE_STYLES[sel.stance]?.border }}>{sel.stance}</span></div>
                <div className="flex items-center justify-between gap-3 text-[12px]"><span className="text-gray-400">Platform</span><span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 font-medium"><PlatformLogo platform={sel.platform} size={12} />{sel.platform}</span></div>
                <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Topic</span><span className="text-gray-700 dark:text-gray-300 font-medium line-clamp-2">{sel.topic}</span></div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* Interactive Atlas Research extension of /dashboard/polls/[id] (insights tab).
   Tab strip swaps content; themes are expandable to reveal sample voices. */
function InsightsSnippet() {
  const [tab, setTab] = useState<'insights' | 'voices' | 'breakdown' | 'sources'>('insights')
  const [openTheme, setOpenTheme] = useState<string | null>(null)
  const reduceMotion = useReducedMotion()
  // Section 03 leads with the nuclear-energy poll so this section
  // demonstrates a different debate than Section 01 (AI jobs) and 02
  // (remote work).
  const leadPoll = DEMO_POLLS.find(p => p.id === 'nuclear') ?? MONITOR_POLLS[0]!

  const TAB_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1]

  const themes = [
    {
      name: 'Climate urgency', count: 280,
      desc: 'Nuclear framed as essential to hit decarbonization targets without grid scarcity',
      sentiment: 'positive',
      sample: 'IEA scenarios increasingly assume tripled nuclear capacity by 2050. Without it the math just does not work.',
    },
    {
      name: 'Waste storage problem', count: 210,
      desc: 'Spent-fuel disposal and long-horizon liability remain the dominant critical thread',
      sentiment: 'negative',
      sample: 'Finland\u2019s Onkalo is the only working deep repository on the planet. \u201CWe\u2019ll solve it later\u201D is not a plan.',
    },
    {
      name: 'Cost of new reactors', count: 175,
      desc: 'Vogtle, Hinkley Point, and EPR program overruns cited as proof of unmanageable economics',
      sentiment: 'negative',
      sample: 'Hinkley Point C is already three times its original budget. No serious utility builds gigawatt reactors at those numbers.',
    },
    {
      name: 'Energy security', count: 160,
      desc: 'Post-Ukraine framing: domestic baseload as strategic insulation from gas markets',
      sentiment: 'positive',
      sample: 'France barely flinched in 2022 because their grid is nuclear. Germany shut theirs and ate the gas-price shock.',
    },
  ]

  return (
    <MockupFrame>
      <SnippetShell>
      <div className="shrink-0 px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
        <div className="flex items-center gap-3 mb-2.5">
          <span aria-hidden="true" className="text-gray-300 dark:text-gray-600 shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
          <CategoryPill cat={leadPoll.category} />
        </div>
        <h1 className="text-[16px] font-semibold text-gray-900 dark:text-gray-100 leading-snug max-w-[960px]">{leadPoll.question}</h1>
      </div>
      {/* Tab strip — clickable, swaps the content below. */}
      <div className="shrink-0 flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {(['insights', 'voices', 'breakdown', 'sources'] as const).map((t) => {
          const active = tab === t
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer bg-transparent active:scale-[0.97] capitalize ${
                active
                  ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white'
                  : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
              }`}
            >
              {t}
            </button>
          )
        })}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14, ease: TAB_EASE }}
          className="px-6 py-5 max-w-[960px] mx-auto w-full space-y-7"
        >
          {tab === 'insights' && (
            <>
              <section>
                <SectionHeader label="Intelligence Brief" />
                <div className="bg-gray-50/70 dark:bg-zinc-900/50 rounded-[14px] border border-gray-100 dark:border-zinc-800 px-5 py-4">
                  <p className="text-[13.5px] text-gray-700 dark:text-gray-300 leading-[1.75]">
                    Nuclear discourse has shifted noticeably this quarter. Climate-driven voices increasingly frame nuclear as essential baseload, citing French capacity and recent SMR pilots; cost overruns at Vogtle and Hinkley Point still dominate the critical column. Forum communities skew supportive (54%) while X is closer to a 50/50 split.
                  </p>
                </div>
              </section>
              <section>
                <SectionHeader label="Key Themes" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {themes.map(theme => {
                    const sentColor = theme.sentiment === 'positive' ? '#2563EB' : '#EF4444'
                    const isOpen = openTheme === theme.name
                    return (
                      <button
                        key={theme.name}
                        type="button"
                        onClick={() => setOpenTheme(isOpen ? null : theme.name)}
                        className={`text-left rounded-[12px] border px-4 py-3.5 transition-[background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.99] cursor-pointer ${
                          isOpen
                            ? 'bg-gray-50 dark:bg-zinc-800/40 border-gray-300 dark:border-zinc-700 shadow-sm'
                            : 'border-gray-100 dark:border-zinc-800 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                          <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">{theme.name}</span>
                          <span className="text-[10px] font-mono tabular-nums text-gray-400 shrink-0">{theme.count} voices</span>
                        </div>
                        <p className="text-[12px] text-gray-500 dark:text-gray-400 leading-[1.5] mb-2 line-clamp-3">{theme.desc}</p>
                        <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: `${sentColor}10`, color: sentColor, border: `1px solid ${sentColor}20` }}>{theme.sentiment}</span>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              key="sample"
                              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: TAB_EASE }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-zinc-800">
                                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-1.5">Representative voice</div>
                                <p className="text-[12px] text-gray-700 dark:text-gray-300 leading-[1.55] italic">&ldquo;{theme.sample}&rdquo;</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </button>
                    )
                  })}
                </div>
              </section>
              <section>
                <SectionHeader label="Risk Assessment" />
                <div className="bg-amber-50/40 dark:bg-amber-950/20 rounded-[14px] border border-amber-100/50 dark:border-amber-900/30 px-5 py-4">
                  <p className="text-[13px] text-gray-700 dark:text-gray-300 leading-[1.65]"><span className="font-semibold">MODERATE</span> &mdash; Public support is rising but cost overruns and waste concerns continue to drive opposition. Monitor regulatory discourse in Germany, France, and the US Northeast.</p>
                </div>
              </section>
            </>
          )}

          {tab === 'voices' && (
            <div>
              <SectionHeader label="Recent voices on this poll" />
              <div className="space-y-0 divide-y divide-gray-100 dark:divide-zinc-800 rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                {DEMO_VOICES.slice(0, 4).map((v, i) => (
                  <DashboardVoiceCard key={i} voice={{ platform: v.platform, source: v.source, time: v.time, text: v.text, stance: v.stance, topic: 'Nuclear energy' }} />
                ))}
              </div>
            </div>
          )}

          {tab === 'breakdown' && (
            <div className="space-y-4">
              <SectionHeader label="Sentiment by platform" />
              <div className="rounded-[14px] border border-gray-100 dark:border-zinc-800 p-5 space-y-4">
                {[
                  { name: 'X',       supportive: 48, color: '#000000', usesLogo: true  },
                  { name: 'Reddit',  supportive: 54, color: '#FF4500', usesLogo: true  },
                  { name: 'News',    supportive: 51, color: '#2563EB', usesLogo: false },
                  { name: 'Forums',  supportive: 58, color: '#8B5CF6', usesLogo: false },
                ].map(p => (
                  <div key={p.name}>
                    <div className="flex items-center justify-between text-[12px] mb-1.5">
                      <div className="flex items-center gap-2">
                        {p.usesLogo ? (
                          <PlatformAvatar platform={p.name} size={20} />
                        ) : (
                          <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0" style={{ background: p.color }}>{p.name[0]}</span>
                        )}
                        <span className="font-medium text-gray-900 dark:text-gray-100">{p.name}</span>
                      </div>
                      <span className="text-gray-400 tabular-nums">{p.supportive}% supportive</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: p.color }}
                        initial={reduceMotion ? { width: `${p.supportive}%` } : { width: 0 }}
                        animate={{ width: `${p.supportive}%` }}
                        transition={{ duration: 0.45, ease: TAB_EASE }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'sources' && (
            <div className="space-y-3">
              <SectionHeader label="Top contributing accounts" />
              {[
                { handle: '@energy_brief',    platform: 'X',      voices: 38, stance: 'Supportive' },
                { handle: 'u/grid_econ',      platform: 'Reddit', voices: 27, stance: 'Divided'    },
                { handle: '@hinkley_critic',  platform: 'X',      voices: 22, stance: 'Critical'   },
                { handle: 'u/smr_skeptic',    platform: 'Reddit', voices: 19, stance: 'Critical'   },
                { handle: '@iea_pathways',    platform: 'X',      voices: 15, stance: 'Supportive' },
              ].map(a => {
                const sStyle = STANCE_STYLES[a.stance] ?? STANCE_STYLES.Neutral!
                return (
                  <div key={a.handle} className="flex items-center justify-between rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlatformAvatar platform={a.platform} size={22} />
                      <span className="text-[12.5px] font-medium text-gray-900 dark:text-gray-100 truncate">{a.handle}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[10px] font-medium px-2 py-[2px] rounded-full border" style={{ color: sStyle.color, backgroundColor: sStyle.bg, borderColor: sStyle.border }}>{a.stance}</span>
                      <span className="text-[11px] text-gray-400 tabular-nums">{a.voices} voices</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      </div>
      </SnippetShell>
    </MockupFrame>
  )
}

// AlertsSnippet — byte-equivalent to /dashboard/alerts (see
// src/app/dashboard/alerts/alerts-client.tsx). Rows are static
// presentational items, same as the real product. The only
// interactive surface is the tab toggle, the TimePills, and the
// New Rule button which opens a Create-Alert-Rule dialog overlayed
// inside the frame (the real product uses a global Dialog; we scope
// it to the mockup so the surrounding page never moves).
function AlertsSnippet() {
  const [tab, setTab] = useState<'events' | 'rules'>('events')
  const [timeRange, setTimeRange] = useState('7d')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [ruleType, setRuleType] = useState<'velocity_spike' | 'sentiment_flip' | 'polarization_shift'>('velocity_spike')
  const [ruleMonitor, setRuleMonitor] = useState('AI governance & frontier policy')
  const [ruleThreshold, setRuleThreshold] = useState('')
  const [openEvent, setOpenEvent] = useState<number | null>(null)
  const reduceMotion = useReducedMotion()
  const { mobile } = useScreen()
  const TAB_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1]
  const DIALOG_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1]

  const ALERT_DOT: Record<string, string> = {
    velocity_spike: 'bg-red-500',
    polarization_shift: 'bg-amber-500',
    sentiment_flip: 'bg-blue-500',
  }
  const TYPE_LABEL: Record<string, string> = {
    velocity_spike: 'Velocity spike',
    polarization_shift: 'Polarization shift',
    sentiment_flip: 'Sentiment flip',
  }

  const active = [
    { type: 'velocity_spike',     monitor: 'Online speech & platform policy', summary: '"Algorithmic liability" voice volume +312% in 6 hours',                detail: 'Sustained spike across X and Reddit. 87 new voices in the last 6h. Stance leaning Supportive (62%).', time: '2h ago' },
    { type: 'polarization_shift', monitor: 'Climate & energy transition',     summary: '"Nuclear baseload" voices split 50/50 between Supportive and Critical', detail: 'Polarization index hit 0.48 (threshold 0.45). Forums skew Supportive; X is now evenly split.',         time: '8h ago' },
    { type: 'sentiment_flip',     monitor: 'Labor markets & automation',      summary: '"Remote work" sentiment flipped Supportive → Divided',                   detail: 'Average sentiment dropped 5.2pts in the last 24h. Return-to-office threads now dominate the top engagement bucket.', time: '1d ago' },
  ]
  const resolved = [
    { type: 'sentiment_flip', monitor: 'AI governance & frontier policy', summary: '"Frontier model audits" flipped Critical → Supportive', detail: '', time: '3d ago' },
  ]
  const rules = [
    { type: 'velocity_spike',     monitor: 'All monitors',                       threshold: 200, created: '12d' },
    { type: 'sentiment_flip',     monitor: 'AI governance & frontier policy',    threshold: 5,   created: '8d'  },
    { type: 'polarization_shift', monitor: 'Climate & energy transition',        threshold: 45,  created: '4d'  },
  ]

  return (
    <MockupFrame>
      {/* `relative` so the New-Rule dialog can be positioned absolutely
          inside this frame instead of escaping to the document. */}
      <div className="relative w-full flex flex-col" style={{ aspectRatio: mobile ? '4 / 3' : '1320 / 760' }}>
        {/* Header — mirrors the real PageHeader (sticky, blurred). */}
        <div className="flex items-center justify-between gap-4 px-6 py-3.5 bg-bg-secondary/80 backdrop-blur-sm border-b border-border min-w-0 shrink-0">
          <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Alerts</h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900">
              {(['events', 'rules'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] capitalize ${
                    tab === t
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-black'
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <TimePills value={timeRange} onChange={setTimeRange} />
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 dark:bg-white text-white dark:text-black text-[13px] font-medium transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:scale-[0.97]"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5"  y1="12" x2="19" y2="12" />
              </svg>
              New Rule
            </button>
          </div>
        </div>

        {/* Body — mirrors `flex-1 overflow-y-auto px-6 py-4 space-y-5`. */}
        <div className="flex-1 overflow-y-auto px-6 py-4 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14, ease: TAB_EASE }}
              className="space-y-5"
            >
          {tab === 'events' ? (
            <>
              <section>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Active ({active.length})</div>
                <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                  {active.map((evt, i) => {
                    const isVelocity = evt.type === 'velocity_spike'
                    const isOpen = openEvent === i
                    return (
                      <div key={i} className={i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''}>
                        <button
                          type="button"
                          onClick={() => setOpenEvent(isOpen ? null : i)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13px] text-left transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.995] ${
                            isVelocity
                              ? 'bg-red-50/30 dark:bg-red-950/20 hover:bg-red-50/50 dark:hover:bg-red-950/30'
                              : 'hover:bg-gray-50/50 dark:hover:bg-zinc-800/30'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                          <span className="font-medium text-gray-900 dark:text-gray-100">{TYPE_LABEL[evt.type]}</span>
                          <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                          <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              key="detail"
                              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: TAB_EASE }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 py-2.5 bg-gray-50/60 dark:bg-zinc-900/40 border-t border-gray-100 dark:border-zinc-800 text-[12px] text-gray-600 dark:text-gray-300 leading-[1.55]">
                                {evt.detail}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Resolved ({resolved.length})</div>
                <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                  {resolved.map((evt, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-3 px-4 py-2.5 text-[13px] opacity-50 ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''}`}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                      <span className="font-medium text-gray-900 dark:text-gray-100">{TYPE_LABEL[evt.type]}</span>
                      <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                      <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                    <th className="py-2 px-4 text-left">Type</th>
                    <th className="py-2 px-2 text-left">Monitor</th>
                    <th className="py-2 px-2 text-right">Threshold</th>
                    <th className="py-2 px-2 text-right">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r, i) => (
                    <tr key={i} className="border-b border-gray-50 dark:border-zinc-900 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-[background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">
                      <td className="py-2.5 px-4 text-[13px] font-medium text-gray-900 dark:text-gray-100">{TYPE_LABEL[r.type]}</td>
                      <td className="py-2.5 px-2 text-[13px] text-gray-500 dark:text-gray-400">{r.monitor}</td>
                      <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{r.threshold}</td>
                      <td className="py-2.5 px-2 text-right text-[12px] text-gray-400">{r.created}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Contained Create Alert Rule dialog. Lives inside the mockup
            frame (absolute) instead of the document so the frame size
            never changes. Form fields and Coming-soon pill mirror the
            real product (alerts-client.tsx). */}
        <AnimatePresence>
          {dialogOpen && (
            <>
              <motion.div
                key="alerts-backdrop"
                className="absolute inset-0 z-20 bg-black/30 dark:bg-black/55"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: DIALOG_EASE }}
                onClick={() => setDialogOpen(false)}
              />
              <div className="absolute inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
                <motion.div
                  key="alerts-dialog"
                  role="dialog"
                  aria-modal="true"
                  className="pointer-events-auto w-full max-w-[380px] rounded-[16px] bg-bg-secondary border border-border shadow-2xl will-change-transform"
                  style={{ transformOrigin: 'center' }}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 2 }}
                  transition={{ duration: reduceMotion ? 0 : 0.24, ease: DIALOG_EASE }}
                >
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800">
                    <h2 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">Create Alert Rule</h2>
                    <button
                      type="button"
                      onClick={() => setDialogOpen(false)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-[color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.92] p-1 -mr-1"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <form className="px-5 py-4 space-y-4" onSubmit={(e) => { e.preventDefault(); setDialogOpen(false) }}>
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-medium text-gray-700 dark:text-gray-300">Trigger Type</label>
                      <div className="relative">
                        <select
                          value={ruleType}
                          onChange={(e) => setRuleType(e.target.value as typeof ruleType)}
                          className="w-full appearance-none rounded-[10px] border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-[13px] text-gray-900 dark:text-gray-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white pr-9"
                        >
                          <option value="velocity_spike">Velocity Spike</option>
                          <option value="sentiment_flip">Sentiment Flip</option>
                          <option value="polarization_shift">Polarization Shift</option>
                        </select>
                        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-medium text-gray-700 dark:text-gray-300">Monitor</label>
                      <div className="relative">
                        <select
                          value={ruleMonitor}
                          onChange={(e) => setRuleMonitor(e.target.value)}
                          className="w-full appearance-none rounded-[10px] border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-[13px] text-gray-900 dark:text-gray-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white pr-9"
                        >
                          <option>AI governance &amp; frontier policy</option>
                          <option>Climate &amp; energy transition</option>
                          <option>Online speech &amp; platform policy</option>
                          <option>Labor markets &amp; automation</option>
                          <option>All monitors</option>
                        </select>
                        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-medium text-gray-700 dark:text-gray-300">Threshold</label>
                      <input
                        type="number"
                        placeholder="e.g. 200"
                        value={ruleThreshold}
                        onChange={(e) => setRuleThreshold(e.target.value)}
                        className="w-full rounded-[10px] border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-[13px] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white"
                      />
                    </div>
                    <div className="flex justify-end items-center gap-2 pt-1 flex-wrap">
                      <button type="button" onClick={() => setDialogOpen(false)} className="rounded-[10px] px-3 py-2 text-[13px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]">Cancel</button>
                      <button type="submit" disabled className="rounded-[10px] px-3 py-2 text-[13px] font-medium text-white bg-gray-900 dark:bg-white dark:text-black opacity-50 cursor-not-allowed">Create</button>
                      <span className="ml-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-400">Coming soon</span>
                    </div>
                  </form>
                </motion.div>
              </div>
            </>
          )}
        </AnimatePresence>
      </div>
    </MockupFrame>
  )
}

/* Interactive Atlas Research extension of /dashboard/export. */
function ExportSnippet() {
  const [selected, setSelected] = useState<Set<string>>(new Set(['ai-jobs', 'remote']))
  const [format, setFormat] = useState('csv')
  const [copied, setCopied] = useState(false)
  const [exported, setExported] = useState(false)
  const [schedules, setSchedules] = useState([
    { label: 'Weekly sentiment digest', detail: 'PDF, Mondays', on: true },
    { label: 'Daily data dump', detail: 'JSON, webhook', on: false },
  ])
  const reduceMotion = useReducedMotion()
  const EASE: [number, number, number, number] = [0.23, 1, 0.32, 1]

  function togglePoll(id: string) {
    setSelected((p) => {
      const n = new Set(p)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }
  function toggleSchedule(label: string) { setSchedules(prev => prev.map(s => s.label === label ? { ...s, on: !s.on } : s)) }
  function handleDownload() {
    if (selected.size === 0) return
    setExported(true)
    setTimeout(() => setExported(false), 1800)
  }

  return (
    <MockupFrame>
      <SnippetShell>
      <div className="shrink-0 flex items-center justify-between gap-4 px-6 py-3.5 bg-bg-secondary/80 backdrop-blur-sm border-b border-border min-w-0">
        <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Export</h1>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-5 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center gap-2"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">Quick Export</span></div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-gray-700 dark:text-gray-300">Polls</span>
                <button
                  type="button"
                  onClick={() => setSelected(selected.size === DEMO_POLLS.length ? new Set() : new Set(DEMO_POLLS.map(p => p.id)))}
                  className="text-[11px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-[color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96]"
                >
                  {selected.size === DEMO_POLLS.length ? 'Deselect all' : 'Select all'}
                </button>
              </div>
              <div className="rounded-[10px] border border-gray-200 dark:border-zinc-700 p-2.5 space-y-2">
                {DEMO_POLLS.map(p => (
                  <label key={p.id} className="flex items-center gap-2.5 cursor-pointer group">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => togglePoll(p.id)} className="w-4 h-4 rounded border-gray-300 dark:border-zinc-600 text-gray-900 focus:ring-gray-500" />
                    <span className="text-[13px] text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-[color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">{p.question}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-gray-700 dark:text-gray-300">Format</span>
              <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900 w-fit">
                {['csv', 'json', 'pdf'].map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] uppercase ${
                      format === f ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              disabled={selected.size === 0 || exported}
              className="relative flex items-center justify-center gap-1.5 w-full py-[8px] rounded-[10px] bg-gray-900 dark:bg-white text-white dark:text-black text-[13px] font-medium transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 active:enabled:scale-[0.985] disabled:opacity-50"
            >
              <AnimatePresence mode="wait" initial={false}>
                {exported ? (
                  <motion.span
                    key="exported"
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE }}
                    className="flex items-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    Exported
                  </motion.span>
                ) : (
                  <motion.span
                    key="download"
                    initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    transition={{ duration: 0.18, ease: EASE }}
                    className="flex items-center gap-1.5"
                  >
                    Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''}` : ''}
                    {selected.size > 0 && <span className="text-[10px] uppercase opacity-60">{format}</span>}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center gap-2"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">Scheduled Reports</span></div>
            {schedules.map(s => (
              <div key={s.label} className="flex items-center justify-between rounded-[10px] border border-gray-200 dark:border-zinc-700 p-3">
                <div><p className="text-[13px] font-medium text-gray-900 dark:text-gray-100">{s.label}</p><p className="text-[11px] text-gray-400">{s.detail}</p></div>
                <button
                  type="button"
                  onClick={() => toggleSchedule(s.label)}
                  aria-pressed={s.on}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.95] cursor-pointer ${s.on ? 'bg-blue-500' : 'bg-gray-200 dark:bg-zinc-700'}`}
                >
                  <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${s.on ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
            <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 mt-2">
              <div className="flex items-center gap-2 mb-3"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">API Access</span></div>
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">Production key</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[12px] font-mono text-gray-500 bg-gray-50 dark:bg-zinc-900 rounded-lg px-3 py-2 border border-gray-100 dark:border-zinc-800 truncate">atlas_live_pk_••••••••••••</code>
                  <button
                    type="button"
                    onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }}
                    className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] shrink-0"
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </SnippetShell>
    </MockupFrame>
  )
}

/* ─── Demo Sections ─── */

function DemoSection({ num, heading, description, mobile, px, mockup, subs, onOpenSpec }: {
  num: string; heading: React.ReactNode; description: string; mobile: boolean; px: number
  mockup?: React.ReactNode; subs?: { left: [string, string][]; right: [string, string][] }
  onOpenSpec?: (key: string) => void
}) {
  return (
    <Reveal>
      <div
        id={`section-${num}`}
        style={{ padding: `${mobile ? 48 : 90}px ${px}px 0`, scrollMarginTop: 80 }}
      >
        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 16 : 40 }}>
          <div style={{ width: mobile ? '100%' : 500, paddingLeft: mobile ? 0 : 30, flexShrink: 0 }}>
            <Link href={`#section-${num}`} className="no-underline group">
              <span className="text-[12px] font-medium tracking-[0.06em] uppercase text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors" style={{ fontFamily: MONO }}>{num}</span>
            </Link>
            <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: '12px 0 0' }}>
              {heading}
            </h2>
          </div>
          <div style={{ flex: 1, paddingTop: mobile ? 0 : 36 }}>
            <p className="text-black dark:text-gray-100" style={{ fontSize: mobile ? 18 : 24, letterSpacing: '-0.29px', lineHeight: mobile ? '26px' : '31.92px', fontFamily: FONT, margin: 0 }}>
              {description}
            </p>
          </div>
        </div>
        {mockup && (
          <div style={{ marginTop: mobile ? 32 : 70 }}>{mockup}</div>
        )}
        {subs && (
          <div className={`grid ${mobile ? 'grid-cols-2' : 'grid-cols-4'} gap-0`} style={{ marginTop: mobile ? 20 : 36 }}>
            {[...subs.left, ...subs.right].map(([n, l]) => <SubLabel key={n} n={n} l={l} onClick={() => onOpenSpec?.(n)} />)}
          </div>
        )}
      </div>
    </Reveal>
  )
}

const SPECS: Record<string, { title: string; description: string; details: string[] }> = {
  '1.1': { title: 'Monitors', description: 'Group related polls under a single monitor to track macro-level sentiment across an entire topic area.', details: ['Custom naming and color coding', 'Aggregate sentiment across all child polls', 'Real-time voice count and velocity roll-up', 'Share monitors across team members'] },
  '1.2': { title: 'Tracked Polls', description: 'Every poll inside a monitor is displayed with its own sentiment, voice count, velocity, and sparkline trend.', details: ['One-click add/remove polls from monitors', 'Sort by sentiment, velocity, or voice count', 'Inline sparklines show 30-day trend at a glance', 'Click any row to drill into the full poll detail'] },
  '1.3': { title: 'Sentiment Trends', description: 'Historical sentiment data for every monitor, with configurable time ranges and exportable charts.', details: ['24h, 7d, 30d, 90d time windows', 'Overlay multiple monitors on one chart', 'Detect inflection points automatically', 'Export chart data as CSV or PNG'] },
  '1.4': { title: 'Platforms', description: 'See which platforms are driving the conversation. Break down voice counts and sentiment by source.', details: ['Multi-platform coverage', 'Per-platform sentiment comparison', 'Platform-specific engagement metrics', 'Filter monitors to one or more platforms'] },
  '2.1': { title: 'Voice Feed', description: 'A real-time stream of classified voices for each poll, with stance labels, engagement scores, and AI summaries.', details: ['Auto-refresh every 60 seconds', 'AI-generated one-line summaries', 'Platform icon and handle for attribution', 'Engagement count (likes, upvotes, replies)'] },
  '2.2': { title: 'Stance Filters', description: 'Filter the voice feed by stance classification: Critical, Supportive, Neutral, or Divided.', details: ['One-click toggle filters', 'Combined multi-stance selection', 'Live count badges on each filter pill', 'Filters persist across page navigation'] },
  '2.3': { title: 'Voice Detail', description: 'Expand any voice to see the full original post, AI classification breakdown, and related context.', details: ['Full original post text with formatting', 'AI stance classification with confidence score', 'Topic and sub-topic assignment', 'Link back to the source platform'] },
  '2.4': { title: 'Engagement', description: 'Surface the most engaged voices first. Sort by likes, upvotes, replies, or a blended engagement score.', details: ['Sort by Top (engagement) or Recent (time)', 'Blended engagement score across platforms', 'Highlight viral voices with high velocity', 'Filter to show only voices above a threshold'] },
  '3.1': { title: 'Intelligence Brief', description: 'AI-generated narrative summary of the current discourse, updated as new voices arrive.', details: ['Automatic regeneration on significant shifts', 'Platform-by-platform sentiment breakdown', 'Key inflection points called out', 'Configurable brief length and focus'] },
  '3.2': { title: 'Key Themes', description: 'AI extracts the dominant themes from hundreds of voices and presents them as tagged clusters.', details: ['Automatic theme detection with NLP', 'Voice count and sentiment per theme', 'Representative quote for each cluster', 'Track theme evolution over time'] },
  '3.3': { title: 'Risk Assessment', description: 'A color-coded risk level (Low, Moderate, High, Critical) with an AI-written explanation of why.', details: ['Factors in velocity, polarization, volume', 'Historical comparison to past events', 'Sector-specific impact analysis', 'Triggers alerts when risk level escalates'] },
  '4.1': { title: 'Alert Events', description: 'Every triggered alert is logged as an event with timestamp, type, and the triggering data point.', details: ['Velocity spikes shown in red with pulse', 'Polarization shifts shown in amber', 'Volume surges shown in blue', 'Click to expand and see full context'] },
  '4.2': { title: 'Rules', description: 'Define custom alert rules based on sentiment thresholds, velocity, volume, or polarization scores.', details: ['Configurable thresholds per metric', 'Apply rules to specific monitors or polls', 'Email and webhook notification channels', 'Pause / resume rules without deleting'] },
  '4.3': { title: 'Real-Time Triggers', description: 'Alerts fire within seconds of the triggering condition being met. No polling, no delay.', details: ['WebSocket-based real-time pipeline', 'Sub-second detection for velocity spikes', 'Configurable cooldown to avoid alert fatigue', 'Batch similar alerts within a time window'] },
  '5.1': { title: 'Export', description: 'Download poll data, voice data, and sentiment history in CSV, JSON, or branded PDF reports.', details: ['Select individual polls or entire monitors', 'Choose columns and date range', 'Branded PDF with your organization logo', 'Scheduled weekly or daily exports'] },
  '5.2': { title: 'API Access', description: 'Full REST API for programmatic access to polls, voices, sentiment data, and alerts.', details: ['Production and staging API keys', 'Rate-limited to 1,000 requests/minute', 'Webhook support for real-time events', 'OpenAPI spec available for code generation'] },
  '5.3': { title: 'Reports', description: 'Automated reports delivered to your inbox on a schedule you define.', details: ['Weekly digest with top movers and key themes', 'Daily data dump in your preferred format', 'Custom report templates per monitor', 'Webhook delivery for pipeline integration'] },
}

// iOS / Linear drawer curve — matches the @ease-drawer var from the skill
const DRAWER_EASE = [0.32, 0.72, 0, 1] as const
const DRAWER_OPEN_MS = 0.32   // 320ms — Linear opens slightly slower than Sonner; gives the slide a perceptible weight
const DRAWER_CLOSE_MS = 0.22  // 220ms — close is snappier; release should always feel responsive (skill rule)

type SpecData = { title: string; description: string; details: string[] }

/* ─── Spec drawer visuals ────────────────────────────────────────────
   Each spec key (1.1 → 5.3) gets a unique figure/table/chart so the
   side drawer never reads as bullet text alone. Visuals reuse the
   same primitives as the dashboard (SentimentBar, Sparkline, etc.)
   so the spec page feels continuous with the product. */

function SpecLineChart() {
  // Two-series sentiment chart over 30 days (Climate vs AI governance)
  const series = [
    { color: '#22C55E', label: 'Climate & energy',           data: [52,53,52,54,55,53,54,55,56,57,55,56,58,57,58,59,58,60,61,60,62,61,63,64,62,63,65,64,66,67] },
    { color: '#3B82F6', label: 'AI governance',              data: [44,43,45,46,45,47,46,48,47,49,48,50,49,51,50,52,51,53,52,54,53,55,54,56,55,57,56,58,57,59] },
  ]
  const W = 360
  const H = 120
  const yMin = 40
  const yMax = 70
  const toPath = (data: number[]) => {
    const step = W / (data.length - 1)
    return data
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(H - ((v - yMin) / (yMax - yMin)) * H).toFixed(1)}`)
      .join(' ')
  }
  return (
    <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Sentiment · 30d</span>
        <div className="flex items-center gap-3 text-[10px]">
          {series.map(s => (
            <span key={s.label} className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full h-auto">
        {[0.25, 0.5, 0.75].map(t => (
          <line key={t} x1="0" x2={W} y1={H * t} y2={H * t} stroke="currentColor" strokeOpacity={0.06} />
        ))}
        {series.map((s, idx) => (
          <g key={s.label}>
            <motion.path
              d={toPath(s.data)}
              stroke={s.color}
              strokeWidth={1.6}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1], delay: 0.1 + idx * 0.08 }}
            />
          </g>
        ))}
        <text x="0"    y={H + 12} fontSize="9" fill="currentColor" fillOpacity={0.4}>30d ago</text>
        <text x={W/2} y={H + 12} fontSize="9" fill="currentColor" fillOpacity={0.4} textAnchor="middle">15d</text>
        <text x={W}    y={H + 12} fontSize="9" fill="currentColor" fillOpacity={0.4} textAnchor="end">today</text>
      </svg>
    </div>
  )
}

function SpecVisual({ specKey }: { specKey: string }) {
  const ease: [number, number, number, number] = [0.23, 1, 0.32, 1]

  switch (specKey) {
    case '1.1': {
      const monitors = [
        { name: 'Climate & energy transition',   polls: 4, color: '#14B8A6', sent: 52 },
        { name: 'AI governance & frontier',      polls: 3, color: '#3B82F6', sent: 61 },
        { name: 'Online speech & platform',      polls: 2, color: '#EF4444', sent: 38 },
        { name: 'Labor markets & automation',    polls: 3, color: '#F59E0B', sent: 44 },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
          {monitors.map((m, i) => (
            <div key={m.name} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''}`}>
              <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: m.color }} />
              <span className="text-[12.5px] font-medium text-gray-900 dark:text-gray-100 truncate flex-1">{m.name}</span>
              <span className="text-[10px] font-mono tabular-nums text-gray-400 shrink-0">{m.polls} polls</span>
              <div className="w-16 shrink-0"><SentimentBar value={m.sent} /></div>
            </div>
          ))}
        </div>
      )
    }
    case '1.2': {
      const rows = [
        { q: 'Is nuclear power essential to net-zero by 2050?', sent: 31, voices: 1842, spark: [33,34,32,33,32,31,31,30,31,30,31,31] },
        { q: 'Should AI-generated content carry a watermark?',  sent: 64, voices: 1208, spark: [58,59,60,61,62,63,63,64,63,64,64,64] },
        { q: 'Has remote work been a net positive?',            sent: 28, voices:  967, spark: [33,32,31,30,29,28,28,27,28,28,28,28] },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-[9px] font-semibold text-gray-400 uppercase tracking-[0.08em] border-b border-gray-100 dark:border-zinc-800">
                <th className="py-2 px-3 text-left">Poll</th>
                <th className="py-2 px-2 w-[70px]">Sentiment</th>
                <th className="py-2 px-2 text-right w-[44px]">Voices</th>
                <th className="py-2 px-2 w-[48px]">30d</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.q} className="border-b border-gray-50 dark:border-zinc-900 last:border-0">
                  <td className="py-2 px-3"><div className="text-[12px] font-medium text-gray-900 dark:text-gray-100 line-clamp-1">{r.q}</div></td>
                  <td className="py-2 px-2"><SentimentBar value={r.sent} /></td>
                  <td className="py-2 px-2 text-right text-[11px] text-gray-400 tabular-nums">{r.voices.toLocaleString()}</td>
                  <td className="py-2 px-2"><Sparkline data={r.spark} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    case '1.3': return <SpecLineChart />
    case '1.4': {
      const platforms = [
        { name: 'X',       voices: 1240, pct: 53, color: '#000000', usesLogo: true  },
        { name: 'Reddit',  voices:  612, pct: 26, color: '#FF4500', usesLogo: true  },
        { name: 'News',    voices:  332, pct: 14, color: '#2563EB', usesLogo: false },
        { name: 'Forums',  voices:  166, pct:  7, color: '#8B5CF6', usesLogo: false },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-3">
          {platforms.map((p, i) => (
            <div key={p.name}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  {p.usesLogo ? <PlatformAvatar platform={p.name} size={18} />
                              : <span className="w-[18px] h-[18px] rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0" style={{ background: p.color }}>{p.name[0]}</span>}
                  <span className="text-[12.5px] font-medium text-gray-900 dark:text-gray-100">{p.name}</span>
                </div>
                <span className="text-[10px] text-gray-400 tabular-nums">{p.voices.toLocaleString()} · {p.pct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ background: p.color }}
                  initial={{ width: 0 }} animate={{ width: `${p.pct}%` }}
                  transition={{ duration: 0.5, ease, delay: 0.1 + i * 0.06 }} />
              </div>
            </div>
          ))}
        </div>
      )
    }
    case '2.1': {
      const voices = [
        { platform: 'X',      handle: '@energy_brief',      text: 'IEA pathways now require tripled nuclear capacity by 2050. The math doesn\u2019t work without it.', stance: 'Supportive', time: '2m' },
        { platform: 'Reddit', handle: 'u/grid_econ',        text: 'Hinkley Point C is 3x its original budget. No serious utility is building gigawatt reactors at those numbers.', stance: 'Critical',  time: '14m' },
        { platform: 'X',      handle: '@smr_pathways',      text: 'SMR pilots in Ontario and Idaho are de-risking the next decade of deployment.', stance: 'Supportive', time: '32m' },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 divide-y divide-gray-100 dark:divide-zinc-800 overflow-hidden">
          {voices.map((v, i) => {
            const sStyle = STANCE_STYLES[v.stance]!
            return (
              <div key={i} className="flex items-start gap-2.5 px-4 py-3">
                <PlatformAvatar platform={v.platform} size={22} className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[11.5px] font-semibold text-gray-800 dark:text-gray-200 truncate">{v.handle}</span>
                    <span className="text-[10px] text-gray-300">·</span>
                    <span className="text-[10px] text-gray-400 tabular-nums">{v.time}</span>
                  </div>
                  <p className="text-[11.5px] text-gray-500 dark:text-gray-400 leading-[1.5] line-clamp-2">{v.text}</p>
                  <span className="inline-block mt-1.5 text-[9.5px] font-medium px-1.5 py-[1px] rounded-full border" style={{ color: sStyle.color, backgroundColor: sStyle.bg, borderColor: sStyle.border }}>{v.stance}</span>
                </div>
              </div>
            )
          })}
        </div>
      )
    }
    case '2.2': {
      const stances = [
        { name: 'All',        count: 124, active: true,  color: '#111827' },
        { name: 'Critical',   count:  48, active: false, color: STANCE_STYLES.Critical!.color },
        { name: 'Supportive', count:  62, active: true,  color: STANCE_STYLES.Supportive!.color },
        { name: 'Neutral',    count:   8, active: false, color: STANCE_STYLES.Neutral!.color },
        { name: 'Divided',    count:   6, active: false, color: STANCE_STYLES.Divided!.color },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4">
          <div className="flex flex-wrap gap-1.5">
            {stances.map(s => (
              <span
                key={s.name}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-full border tabular-nums ${s.active ? 'ring-2 ring-offset-1 ring-gray-300 dark:ring-zinc-600' : ''}`}
                style={{ color: s.color, backgroundColor: s.name === 'All' && s.active ? s.color : `${s.color}10`, borderColor: `${s.color}30`, ...(s.name === 'All' && s.active ? { color: '#fff' } : {}) }}
              >
                {s.name} {s.count}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-gray-400">2 active filters · 110 voices visible of 124</p>
        </div>
      )
    }
    case '2.3': {
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <PlatformAvatar platform="X" size={22} />
            <span className="text-[12px] font-semibold text-gray-800 dark:text-gray-200">@energy_brief</span>
            <span className="ml-auto text-[10px] font-mono text-gray-300">2m</span>
          </div>
          <p className="text-[12px] text-gray-700 dark:text-gray-300 leading-[1.55] italic">&ldquo;IEA pathways now require tripled nuclear capacity by 2050. The math doesn&rsquo;t work without it.&rdquo;</p>
          <div className="rounded-[10px] border border-gray-100 dark:border-zinc-800 p-3 space-y-2 text-[11.5px]">
            <div className="flex justify-between"><span className="text-gray-400">Stance</span><span className="px-1.5 py-[1px] rounded-full text-[9.5px] font-medium border" style={{ color: STANCE_STYLES.Supportive!.color, backgroundColor: STANCE_STYLES.Supportive!.bg, borderColor: STANCE_STYLES.Supportive!.border }}>Supportive · 94%</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Platform</span><span className="flex items-center gap-1 text-gray-700 dark:text-gray-300 font-medium"><PlatformLogo platform="X" size={10} />X</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Topic</span><span className="text-gray-700 dark:text-gray-300 font-medium">Nuclear baseload</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Engagement</span><span className="text-gray-700 dark:text-gray-300 font-medium tabular-nums">2,431</span></div>
          </div>
        </div>
      )
    }
    case '2.4': {
      const ranked = [
        { handle: '@ceo_no_filter',       eng: 8470, pct: 100 },
        { handle: 'u/manager_in_chicago', eng: 5210, pct:  62 },
        { handle: '@energy_brief',        eng: 2431, pct:  29 },
        { handle: 'u/grid_econ',          eng: 1840, pct:  22 },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-2.5">
          {ranked.map((r, i) => (
            <div key={r.handle}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-gray-400 tabular-nums w-4">#{i + 1}</span>
                  <PlatformAvatar platform={r.handle.startsWith('@') ? 'X' : 'Reddit'} size={16} />
                  <span className="text-[11.5px] font-medium text-gray-800 dark:text-gray-200">{r.handle}</span>
                </div>
                <span className="text-[10px] text-gray-400 tabular-nums">{r.eng.toLocaleString()}</span>
              </div>
              <div className="h-1 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                <motion.div className="h-full rounded-full bg-gray-900 dark:bg-white"
                  initial={{ width: 0 }} animate={{ width: `${r.pct}%` }}
                  transition={{ duration: 0.45, ease, delay: 0.1 + i * 0.06 }} />
              </div>
            </div>
          ))}
        </div>
      )
    }
    case '3.1': {
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50/50 dark:bg-zinc-900/40 border-b border-gray-100 dark:border-zinc-800">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Intelligence brief</span>
            <span className="text-[10px] font-mono text-gray-400 tabular-nums">updated 2m ago</span>
          </div>
          <div className="px-4 py-3.5 space-y-2.5">
            <p className="text-[12.5px] text-gray-700 dark:text-gray-300 leading-[1.65]">
              Nuclear support continues to rise on energy-security framing. Reddit communities skew Supportive (54%) while X is closer to 50/50. Cost-overrun threads (Vogtle, Hinkley) still dominate the critical column.
            </p>
            <div className="flex items-center gap-2 pt-1.5">
              <span className="text-[10px] font-medium px-2 py-[2px] rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">+3.2 7d</span>
              <span className="text-[10px] font-medium px-2 py-[2px] rounded-full bg-gray-100 text-gray-500 border border-gray-200">4 platforms</span>
              <span className="text-[10px] font-medium px-2 py-[2px] rounded-full bg-gray-100 text-gray-500 border border-gray-200">1,842 voices</span>
            </div>
          </div>
        </div>
      )
    }
    case '3.2': {
      const themes = [
        { name: 'Climate urgency',     count: 280, color: '#22C55E' },
        { name: 'Waste storage',       count: 210, color: '#EF4444' },
        { name: 'Cost of new reactors',count: 175, color: '#EF4444' },
        { name: 'Energy security',     count: 160, color: '#22C55E' },
      ]
      return (
        <div className="grid grid-cols-2 gap-2">
          {themes.map((t, i) => (
            <motion.div
              key={t.name}
              className="rounded-[10px] border border-gray-100 dark:border-zinc-800 px-3 py-2.5"
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease, delay: 0.1 + i * 0.05 }}
            >
              <div className="flex items-center justify-between mb-0.5 min-w-0">
                <span className="text-[12px] font-semibold text-gray-900 dark:text-gray-100 truncate">{t.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono tabular-nums text-gray-400">{t.count}</span>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: t.color }} />
              </div>
            </motion.div>
          ))}
        </div>
      )
    }
    case '3.3': {
      const levels = ['Low', 'Moderate', 'High', 'Critical']
      const colors = ['#22C55E', '#F59E0B', '#F97316', '#EF4444']
      const current = 1 // Moderate
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Risk level</span>
            <span className="text-[12px] font-semibold" style={{ color: colors[current] }}>{levels[current]}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {levels.map((l, i) => (
              <div key={l} className="flex flex-col items-center gap-1">
                <motion.div
                  className="h-2 w-full rounded-full"
                  style={{ background: i <= current ? colors[i] : 'rgba(0,0,0,0.06)' }}
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                  transition={{ duration: 0.3, ease, delay: 0.1 + i * 0.06 }}
                />
                <span className={`text-[9.5px] tabular-nums ${i === current ? 'text-gray-700 dark:text-gray-300 font-semibold' : 'text-gray-400'}`}>{l}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400 leading-[1.55]">
            Public support is rising but cost overruns and waste concerns continue to drive opposition.
          </p>
        </div>
      )
    }
    case '4.1': {
      const events = [
        { type: 'Velocity spike',     monitor: 'Online speech',  dot: 'bg-red-500',    pulse: true,  time: '2m'  },
        { type: 'Polarization shift', monitor: 'Climate & energy', dot: 'bg-amber-500',pulse: false, time: '38m' },
        { type: 'Sentiment flip',     monitor: 'Labor markets',  dot: 'bg-blue-500',   pulse: false, time: '1h'  },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
          {events.map((e, i) => (
            <div key={i} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''} ${e.pulse ? 'bg-red-50/30 dark:bg-red-950/20' : ''}`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${e.dot} ${e.pulse ? 'animate-pulse' : ''}`} />
              <span className="text-[12px] font-medium text-gray-900 dark:text-gray-100">{e.type}</span>
              <span className="text-[11px] text-gray-400 truncate flex-1">{e.monitor}</span>
              <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500">{e.time}</span>
            </div>
          ))}
        </div>
      )
    }
    case '4.2': {
      const rules = [
        { type: 'Velocity spike',     monitor: 'All monitors',           threshold: '+200%' },
        { type: 'Sentiment flip',     monitor: 'AI governance',          threshold: '±5pts' },
        { type: 'Polarization shift', monitor: 'Climate & energy',       threshold: '0.45'  },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-[9px] font-semibold text-gray-400 uppercase tracking-[0.08em] border-b border-gray-100 dark:border-zinc-800">
                <th className="py-2 px-3 text-left">Type</th>
                <th className="py-2 px-2 text-left">Monitor</th>
                <th className="py-2 px-2 text-right">Threshold</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r, i) => (
                <tr key={i} className="border-b border-gray-50 dark:border-zinc-900 last:border-0">
                  <td className="py-2 px-3 text-[11.5px] font-medium text-gray-900 dark:text-gray-100">{r.type}</td>
                  <td className="py-2 px-2 text-[11.5px] text-gray-500 dark:text-gray-400 truncate">{r.monitor}</td>
                  <td className="py-2 px-2 text-right text-[11px] text-gray-400 tabular-nums">{r.threshold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    case '4.3': {
      // Real-time stream: small SVG with pulse dots
      const W = 360, H = 50
      const pts = [40, 120, 160, 200, 260, 300, 340]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Trigger stream · last 60s</span>
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              live
            </span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
            <line x1="0" x2={W} y1={H/2} y2={H/2} stroke="currentColor" strokeOpacity={0.08} />
            {pts.map((x, i) => (
              <motion.circle
                key={x}
                cx={x} cy={H/2} r={4}
                fill={i === 4 ? '#EF4444' : '#3B82F6'}
                initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.32, ease, delay: 0.1 + i * 0.08 }}
              />
            ))}
            <text x="0"    y={H - 2} fontSize="9" fill="currentColor" fillOpacity={0.4}>-60s</text>
            <text x={W}    y={H - 2} fontSize="9" fill="currentColor" fillOpacity={0.4} textAnchor="end">now</text>
          </svg>
          <div className="mt-2.5 flex items-center justify-between text-[10px] text-gray-400">
            <span>7 events</span>
            <span>p50 latency · 280ms</span>
          </div>
        </div>
      )
    }
    case '5.1': {
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-3">
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Format</span>
            <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900 w-fit">
              {['CSV', 'JSON', 'PDF'].map((f, i) => (
                <span key={f} className={`px-3 py-1 rounded-full text-[10.5px] font-medium uppercase ${i === 0 ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'text-gray-500'}`}>{f}</span>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Selection</span>
            <div className="rounded-[10px] border border-gray-200 dark:border-zinc-700 p-2.5 space-y-1.5">
              {['Nuclear baseload', 'Algorithmic liability', 'Remote work'].map(p => (
                <div key={p} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded border border-gray-300 dark:border-zinc-600 bg-gray-900 dark:bg-white flex items-center justify-center"><svg className="w-2 h-2" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3}><polyline points="20 6 9 17 4 12" stroke="currentColor" className="text-white dark:text-black" /></svg></span>
                  <span className="text-[12px] text-gray-700 dark:text-gray-300">{p}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 w-full py-2 rounded-[10px] bg-gray-900 dark:bg-white text-white dark:text-black text-[12px] font-medium">
            Download 3 polls · CSV
          </div>
        </div>
      )
    }
    case '5.2': {
      return (
        <div className="space-y-3">
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 bg-gray-50/70 dark:bg-zinc-900/40 border-b border-gray-100 dark:border-zinc-800">
              <span className="text-[10px] font-mono text-gray-400">GET /v1/polls</span>
              <span className="text-[9.5px] font-mono text-emerald-500">200 · 124ms</span>
            </div>
            <pre className="px-3 py-3 text-[10.5px] font-mono text-gray-700 dark:text-gray-300 leading-[1.6] whitespace-pre overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
{`curl -H "Authorization: Bearer atlas_live_pk_..." \\
  https://api.atlas.ai/v1/polls?monitor=climate

{
  "id": "mp-004",
  "topic": "Nuclear power...",
  "sentiment": 31,
  "voices": 1842
}`}
            </pre>
          </div>
          <div className="flex items-center gap-2 text-[10.5px] text-gray-400">
            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800">REST</span>
            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800">Webhooks</span>
            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800">OpenAPI</span>
            <span className="ml-auto">1000 req/min</span>
          </div>
        </div>
      )
    }
    case '5.3': {
      const reports = [
        { label: 'Weekly digest',       detail: 'PDF · Mondays 09:00 UTC',  on: true  },
        { label: 'Daily data dump',     detail: 'JSON · Webhook',           on: false },
        { label: 'Risk-level escalation', detail: 'Email · on change',      on: true  },
      ]
      return (
        <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 divide-y divide-gray-100 dark:divide-zinc-800 overflow-hidden">
          {reports.map(r => (
            <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-gray-900 dark:text-gray-100 truncate">{r.label}</p>
                <p className="text-[10.5px] text-gray-400 truncate">{r.detail}</p>
              </div>
              <span className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full ${r.on ? 'bg-blue-500' : 'bg-gray-200 dark:bg-zinc-700'}`}>
                <span className={`block size-3 rounded-full bg-white shadow-sm transform ${r.on ? 'translate-x-[14px]' : 'translate-x-0.5'}`} />
              </span>
            </div>
          ))}
        </div>
      )
    }
    default:
      return null
  }
}

function SpecsPanel({ specKey, onClose }: { specKey: string | null; onClose: () => void }) {
  const reduceMotion = useReducedMotion()

  // Hold the last non-null spec so content stays mounted during the exit animation
  // (without this, content disappears before the panel finishes sliding off)
  const [lastSpec, setLastSpec] = useState<{ key: string; data: SpecData } | null>(null)
  useEffect(() => {
    if (!specKey) return
    const d = SPECS[specKey]
    if (d) setLastSpec({ key: specKey, data: d })
  }, [specKey])

  // ESC to close (Linear drawer behavior)
  useEffect(() => {
    if (!specKey) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [specKey, onClose])

  const liveData: SpecData | undefined = specKey ? SPECS[specKey] : undefined
  const visible: { key: string; data: SpecData } | null =
    lastSpec ?? (specKey && liveData ? { key: specKey, data: liveData } : null)

  return (
    <AnimatePresence onExitComplete={() => setLastSpec(null)}>
      {specKey && visible && (
        <>
          <motion.div
            key="specs-backdrop"
            className="fixed inset-0 z-50 bg-black/20 dark:bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : DRAWER_OPEN_MS, ease: DRAWER_EASE }}
            onClick={onClose}
          />
          <motion.div
            key="specs-panel"
            role="dialog"
            aria-modal="true"
            aria-label={`${visible.key} ${visible.data.title}`}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-[440px] bg-bg-secondary border-l border-border shadow-2xl flex flex-col will-change-transform"
            // Use full transform string for hardware acceleration (framer-motion's
            // `x` shorthand runs on the main thread per Emil's skill notes)
            initial={{ transform: 'translateX(100%)' }}
            animate={{ transform: 'translateX(0%)' }}
            exit={{ transform: 'translateX(100%)' }}
            transition={{
              duration: reduceMotion ? 0 : (specKey ? DRAWER_OPEN_MS : DRAWER_CLOSE_MS),
              ease: DRAWER_EASE,
            }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <span className="text-[12px] font-mono text-gray-400 tabular-nums">{visible.key}</span>
                <span className="text-[15px] font-semibold text-gray-900 dark:text-gray-100">{visible.data.title}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] p-1 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800 active:scale-[0.92] cursor-pointer border-0 bg-transparent"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
              <p className="text-[14px] text-gray-600 dark:text-gray-300 leading-relaxed">{visible.data.description}</p>

              {/* Visual figure / table / chart — every spec gets one */}
              <motion.div
                key={`${visible.key}-visual`}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1], delay: reduceMotion ? 0 : 0.16 }}
              >
                <SpecVisual specKey={visible.key} />
              </motion.div>

              <div>
                <h4 className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-3">Capabilities</h4>
                <div className="space-y-2.5">
                  {visible.data.details.map((d, i) => (
                    <motion.div
                      key={`${visible.key}-${i}`}
                      className="flex items-start gap-2.5"
                      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.24,
                        ease: [0.23, 1, 0.32, 1],
                        delay: reduceMotion ? 0 : 0.22 + i * 0.04, // start after visual; 40ms stagger
                      }}
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-zinc-600 shrink-0" />
                      <span className="text-[13px] text-gray-700 dark:text-gray-300 leading-snug">{d}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function SubLabel({ n, l, onClick }: { n: string; l: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className="group flex items-center gap-2.5 py-3 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors duration-150 cursor-pointer border-b border-transparent" style={{ fontFamily: FONT }}>
      <span className="text-gray-400 tabular-nums font-mono text-[13px] shrink-0">{n}</span>
      <span className="text-gray-600 dark:text-gray-400 text-[14px] flex-1">{l}</span>
      <span className="text-gray-200 dark:text-zinc-700 group-hover:text-gray-400 dark:group-hover:text-zinc-500 transition-colors duration-150 text-[14px] shrink-0">+</span>
    </div>
  )
}

/* ─── The Signal ─── Restored to the original 4-column text-only
   strip per founder feedback. Thumbnails removed; each card is a
   clean editorial entry that routes to a long-form article page
   under /signal/[slug]. Date + tag are intentionally small so the
   title carries the row. */

function SignalEntry({ tag, title, summary, date, isNew, slug }: {
  tag: string
  title: string
  summary: string
  date: string
  isNew?: boolean
  slug: string
}) {
  return (
    <Link
      href={`/signal/${slug}`}
      className="group flex flex-col gap-3 no-underline transition-opacity hover:opacity-80"
    >
      <div className="flex items-center gap-2">
        <span
          className={`text-[10px] font-semibold tracking-[0.08em] uppercase px-2 py-[3px] rounded ${
            isNew
              ? 'bg-black dark:bg-white text-white dark:text-black'
              : 'border border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-gray-400'
          }`}
          style={{ fontFamily: MONO }}
        >
          {tag}
        </span>
      </div>
      <h4
        className="text-black dark:text-white"
        style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.2px', lineHeight: '24px', fontFamily: FONT, margin: 0 }}
      >
        {title}
      </h4>
      <p style={{ fontSize: 13.5, letterSpacing: '-0.1px', lineHeight: '20px', color: '#8a8f98', fontFamily: FONT, margin: 0 }}>
        {summary}
      </p>
      <p
        style={{ fontSize: 11, lineHeight: '16px', color: '#9CA3AF', fontFamily: MONO, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 4 }}
      >
        {date}
      </p>
    </Link>
  )
}

function SignalSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div id="signal" style={{ padding: mobile ? '56px 20px 0' : '110px 76px 0', scrollMarginTop: 80 }}>
        <div style={{ display: 'flex', alignItems: mobile ? 'flex-start' : 'baseline', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 4 : 12 }}>
          <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: 0 }}>The Signal</h2>
          <span style={{ fontSize: 14, color: '#9CA3AF', fontFamily: FONT }}>Latest dispatches</span>
        </div>
        <div
          className="border-t border-gray-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10"
          style={{ marginTop: mobile ? 32 : 48, paddingTop: mobile ? 28 : 40 }}
        >
          <SignalEntry
            tag="New"
            title="AI-powered voice extraction"
            summary="Automatically surface the most relevant voices from social conversations for every poll."
            date="Apr 18, 2026"
            isNew
            slug="voice-extraction"
          />
          <SignalEntry
            tag="Analytics"
            title="Regional sentiment breakdowns"
            summary="View sentiment data sliced by geographic region with real-time map visualizations."
            date="Apr 4, 2026"
            slug="regional-breakdowns"
          />
          <SignalEntry
            tag="Integrations"
            title="Saut MCP for developer tools"
            summary="Connect Saut to your existing tools with the Model Context Protocol server."
            date="Mar 21, 2026"
            slug="mcp"
          />
          <SignalEntry
            tag="Core"
            title="Response velocity tracking"
            summary="Measure how fast public opinion shifts with real-time velocity metrics on every poll."
            date="Mar 8, 2026"
            slug="velocity"
          />
        </div>
      </div>
    </Reveal>
  )
}

/* ─── CTA ─── */

function CTASection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '60px 20px 60px' : '120px 46px 80px', textAlign: 'center' }}>
        <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 40 : 72, fontWeight: 600, lineHeight: mobile ? '44px' : '72px', letterSpacing: mobile ? '-0.8px' : '-1.58px', fontFamily: FONT, margin: '0 auto' }}>
          Track the world&rsquo;s voice.
          <br />
          In real time.
        </h2>
        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', justifyContent: 'center', gap: 12, marginTop: mobile ? 24 : 32 }}>
          <SignInButton forceRedirectUrl="/dashboard">
            <button className="inline-flex items-center justify-center rounded-md bg-black dark:bg-white text-white dark:text-black text-[15px] font-semibold border-none cursor-pointer hover:opacity-90 transition-opacity" style={{ height: mobile ? 48 : 40, padding: '0 20px', fontFamily: FONT }}>Sign in</button>
          </SignInButton>
          <Link href="/enterprise/contact" className="inline-flex items-center justify-center rounded-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-black dark:text-white text-[15px] font-semibold no-underline hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors" style={{ height: mobile ? 48 : 40, padding: '0 20px', fontFamily: FONT, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>Contact sales</Link>
        </div>
      </div>
    </Reveal>
  )
}

/* ─── Page ─── */

export function EnterpriseClient() {
  const { mobile, width } = useScreen()
  const mounted = width > 0
  const px = mobile ? 20 : 46
  const { isSignedIn } = useUser()
  const { userMemberships } = useOrganizationList({ userMemberships: true })
  const router = useRouter()
  const [activeSpec, setActiveSpec] = useState<string | null>(null)

  const needsScale = !mobile && mounted && width < DESIGN_WIDTH
  const zoom = needsScale ? width / DESIGN_WIDTH : undefined

  useEffect(() => {
    if (isSignedIn && userMemberships.data && userMemberships.data.length > 0) {
      router.replace('/dashboard')
    }
  }, [isSignedIn, userMemberships.data, router])

  if (!mounted) {
    return <div className="bg-white dark:bg-[#09090B] min-h-screen" />
  }

  return (
    <div className="bg-white dark:bg-[#09090B] text-black dark:text-white" style={{ overflow: 'hidden' }}>
      <Nav />

      <main style={{
        width: needsScale ? DESIGN_WIDTH : '100%',
        maxWidth: DESIGN_WIDTH,
        margin: '0 auto',
        zoom,
      }}>
        <Hero />
        <IntroSection />
        <FeatureCards />

        <Divider />
        <DemoSection num="01" heading={<>Track what<br />matters</>} description="Group polls into monitors. Track sentiment shifts across related topics in one view." mobile={mobile} px={px} subs={{ left: [['1.1', 'Monitors'], ['1.3', 'Sentiment Trends']], right: [['1.2', 'Tracked Polls'], ['1.4', 'Platforms']] }} mockup={<ScaledMockup><MonitorSnippet /></ScaledMockup>} onOpenSpec={setActiveSpec} />

        <Divider />
        <DemoSection num="02" heading={<>Hear what people<br />actually think</>} description="Every voice across every platform. Classified by stance, sorted by relevance." mobile={mobile} px={px} subs={{ left: [['2.1', 'Voice Feed'], ['2.3', 'Voice Detail']], right: [['2.2', 'Stance Filters'], ['2.4', 'Engagement']] }} mockup={<ScaledMockup><VoicesSnippet /></ScaledMockup>} onOpenSpec={setActiveSpec} />

        <Divider />
        <DemoSection num="03" heading={<>AI that reads<br />between the lines</>} description="Synthesized briefs, key themes, and risk assessments. Hundreds of voices distilled into what matters." mobile={mobile} px={px} subs={{ left: [['3.1', 'Intelligence Brief'], ['3.3', 'Risk Assessment']], right: [['3.2', 'Key Themes']] }} mockup={<ScaledMockup><InsightsSnippet /></ScaledMockup>} onOpenSpec={setActiveSpec} />

        <Divider />
        <DemoSection num="04" heading={<>Know the moment<br />sentiment shifts</>} description="Velocity spikes, polarization events, volume surges. Surfaced the moment they happen." mobile={mobile} px={px} subs={{ left: [['4.1', 'Alert Events'], ['4.3', 'Real-Time Triggers']], right: [['4.2', 'Rules']] }} mockup={<ScaledMockup><AlertsSnippet /></ScaledMockup>} onOpenSpec={setActiveSpec} />

        <Divider />
        <DemoSection num="05" heading={<>Your data,<br />your way</>} description="CSV, JSON, and PDF exports. REST API for everything. Scheduled reports on autopilot." mobile={mobile} px={px} subs={{ left: [['5.1', 'Export'], ['5.3', 'Reports']], right: [['5.2', 'API Access']] }} mockup={<ScaledMockup><ExportSnippet /></ScaledMockup>} onOpenSpec={setActiveSpec} />

        <Divider />
        <SignalSection />
        <CTASection />
      </main>

      <SpecsPanel specKey={activeSpec} onClose={() => setActiveSpec(null)} />
    </div>
  )
}
