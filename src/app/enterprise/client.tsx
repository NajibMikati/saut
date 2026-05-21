'use client'

import { useRef, useState, useEffect, createContext, useContext } from 'react'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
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
} from '@/components/dashboard/ui'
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
            <Link href="/enterprise/contact" className="text-[14px] font-medium text-white bg-black dark:bg-white dark:text-black rounded-full px-4 py-2 no-underline hover:opacity-90 transition-opacity" style={{ fontFamily: FONT }}>Request access</Link>
          </SignedOut>
          <SignedIn>
            <Link href="/create" className="text-[14px] font-medium text-white bg-black dark:bg-white dark:text-black rounded-full px-4 py-2 no-underline hover:opacity-90 transition-opacity" style={{ fontFamily: FONT }}>Create</Link>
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

/* ─── Hero ─── */

type HeroView = 'overview' | 'monitors' | 'polls' | 'analytics' | 'alerts'

const VIEW_TITLE: Record<HeroView, string> = {
  overview: 'Overview',
  monitors: 'Monitors',
  polls: 'All Polls',
  analytics: 'Analytics',
  alerts: 'Alerts',
}

function HeroProductMockup() {
  const { mobile } = useScreen()
  const [heroRange, setHeroRange] = useState('24h')
  const [activeView, setActiveView] = useState<HeroView>('overview')

  const heroPolls = [
    { question: 'Will AI replace most entry-level white-collar jobs within 5 years?', category: 'Technology', sentiment: 38, voices: 1204, delta24h: -2.1, spark: [42,41,40,39,40,38,37,38,39,38,37,38] },
    { question: 'Is remote work here to stay or will offices win?', category: 'Economy', sentiment: 61, voices: 891, delta24h: 3.4, spark: [56,57,58,59,58,60,59,60,61,60,61,61] },
    { question: 'Should nuclear energy be the backbone of clean energy?', category: 'Environment', sentiment: 52, voices: 847, delta24h: 1.8, spark: [48,49,50,49,51,50,51,52,51,52,53,52] },
    { question: 'Are electric vehicles actually better for the environment?', category: 'Environment', sentiment: 44, voices: 612, delta24h: -0.9, spark: [46,45,46,44,45,44,43,44,44,45,44,44] },
    { question: 'Is a college degree still worth the cost?', category: 'Economy', sentiment: 33, voices: 523, delta24h: -2.7, spark: [38,37,36,35,35,34,34,33,34,33,33,33] },
    { question: 'Is social media doing more harm than good to society?', category: 'Technology', sentiment: 29, voices: 1891, delta24h: -4.1, spark: [36,35,34,33,32,31,31,30,30,29,29,29] },
  ]

  const heroVoices = [
    { platform: 'X', source: '@future_proof', time: '3h ago', text: "I work in accounting and half my tasks are already automated. Give it 3 years and entry-level roles are gone.", stance: 'Critical', topic: 'AI Jobs' },
    { platform: 'Reddit', source: 'u/techoptimist', time: '5h ago', text: "Every generation panics about new technology. ATMs didn't kill bank tellers. AI will create roles we can't imagine yet.", stance: 'Supportive', topic: 'AI Jobs' },
    { platform: 'X', source: '@displaced_analyst', time: '1h ago', text: "My company just laid off 40 junior analysts and replaced them with an AI pipeline. This isn't hypothetical anymore.", stance: 'Critical', topic: 'AI Jobs' },
  ]

  const heroAlerts = [
    { type: 'velocity_spike', label: 'Velocity spike', monitor: 'Tech & Innovation', summary: 'AI job displacement sentiment dropped 4.1 points in 6 hours', time: '2h ago' },
    { type: 'polarization_shift', label: 'Polarization shift', monitor: 'Climate & Env', summary: 'Nuclear energy voices split 50/50', time: '8h ago' },
  ]

  const heroMonitors = [
    { name: 'Climate & Environment', color: '#14B8A6', sentiment: 48, polls: 5, voices: 1432, delta: 0.6,  spark: [44,45,46,45,46,47,46,47,48,47,48,48] },
    { name: 'Tech & Innovation',     color: '#8B5CF6', sentiment: 61, polls: 6, voices: 2207, delta: -1.9, spark: [64,63,63,62,63,62,61,62,61,61,60,61] },
    { name: 'Global Economy',        color: '#F59E0B', sentiment: 38, polls: 4, voices: 1252, delta: -2.4, spark: [42,41,40,41,39,40,38,39,38,38,37,38] },
  ]

  const heroAlertRules = [
    { rule: 'Sentiment drop > 5pts in 6h', monitor: 'Tech & Innovation', last_fired: '2h ago', enabled: true },
    { rule: 'Polarization shift to 50/50',  monitor: 'Climate & Environment', last_fired: '8h ago', enabled: true },
    { rule: 'Voice velocity spike',         monitor: 'All monitors',   last_fired: '14h ago', enabled: true },
    { rule: 'New influencer voice',         monitor: 'All monitors',   last_fired: '1d ago',  enabled: false },
  ]

  const ALERT_DOT: Record<string, string> = { velocity_spike: 'bg-red-500', polarization_shift: 'bg-amber-500', sentiment_flip: 'bg-blue-500' }

  // Analytics view chart data — a 30-day overall sentiment trend
  const sentTrend = [44,45,46,45,46,47,46,47,48,47,48,46,45,44,43,44,43,42,43,44,43,42,43,44,43,44,45,44,44,44]

  // Top action button on the right side of the mockup header changes
  // per view to match what the real product offers there.
  const headerAction: Record<HeroView, { label: string; icon: React.ReactNode } | null> = {
    overview: null,
    monitors: { label: 'New monitor', icon: <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14"/></svg> },
    polls:    { label: 'Create poll',  icon: <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14"/></svg> },
    analytics:null,
    alerts:   { label: 'New rule',     icon: <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14"/></svg> },
  }

  // Right-rail voice feed is only relevant on Overview and All Polls;
  // hide it for views that aren't about voice content.
  const showVoiceFeed = !mobile && (activeView === 'overview' || activeView === 'polls')

  const sidebarNav: { l: string; v: HeroView; badge?: number; icon: React.ReactNode }[] = [
    { l: 'Overview',  v: 'overview',  icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
    { l: 'Monitors',  v: 'monitors',  icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M2 12a10 10 0 1020 0 10 10 0 00-20 0z"/><path d="M12 12l4.5-4.5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg> },
    { l: 'All Polls', v: 'polls',     icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="8" rx="0.5"/><rect x="12" y="6" width="3" height="12" rx="0.5"/><rect x="17" y="13" width="3" height="5" rx="0.5"/></svg> },
    { l: 'Analytics', v: 'analytics', icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/></svg> },
    { l: 'Alerts',    v: 'alerts', badge: 2, icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg> },
  ]

  return (
    <div className="rounded-[12px] overflow-hidden bg-bg-secondary border border-border" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <div className="relative overflow-hidden" style={{ aspectRatio: mobile ? '4 / 3' : '1320 / 700' }}>

        {!mobile && (
          <div className="absolute top-0 left-0 bottom-0 w-[232px] flex flex-col py-3 bg-bg-secondary overflow-hidden text-[13px]">
            <div className="px-2 mb-3">
              {/* Workspace switcher — click resets the demo back to the
                  Overview view. Stays inside the mockup. */}
              <button
                type="button"
                onClick={() => setActiveView('overview')}
                className="flex items-center gap-2.5 w-full px-2 py-2 rounded-[10px] bg-transparent border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors text-left"
              >
                <div className="w-7 h-7 rounded-[10px] bg-blue-700 flex items-center justify-center shadow-sm shrink-0">
                  <span className="text-[10px] font-bold text-white tracking-tight">CL</span>
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate">Civic Lab</div>
                  <div className="text-[10px] text-gray-400 -mt-0.5">Enterprise</div>
                </div>
                <svg className="w-3 h-3 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
              </button>
            </div>
            <div className="px-2 mb-2">
              <div className="flex items-center gap-2 w-full px-3 py-[6px] rounded-[10px] text-[12px] text-gray-400">
                <svg className="w-[13px] h-[13px]" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
                <span className="flex-1 text-left">Search…</span>
                <kbd className="text-[10px] font-mono bg-stone-100 dark:bg-zinc-800 rounded px-1.5 py-0.5 text-gray-400 leading-none">⌘K</kbd>
              </div>
            </div>
            {/* Sidebar nav — clicks switch the main panel's view inside
                the mockup itself, the way the real product does it. No
                navigation, no auth wall — visitors actually get to
                explore each surface. Mobile is non-interactive
                (ScaledMockup disables pointer events on small screens). */}
            <div className="px-2 space-y-0.5">
              {sidebarNav.map(n => {
                const active = activeView === n.v
                const className = `flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] bg-transparent border-0 w-full cursor-pointer text-left transition-colors ${active ? 'bg-white dark:bg-zinc-800 text-gray-900 dark:text-gray-100 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-zinc-800/40 hover:text-gray-900 dark:hover:text-gray-100'}`
                return (
                  <button key={n.l} type="button" onClick={() => setActiveView(n.v)} className={className}>
                    <span className={active ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400'}>{n.icon}</span>
                    <span className="flex-1">{n.l}</span>
                    {n.badge && <span className="text-[10px] font-semibold bg-red-500 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center">{n.badge}</span>}
                  </button>
                )
              })}
            </div>
            <div className="mt-4 mb-2 px-4"><div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Tools</div></div>
            <div className="px-2 space-y-0.5">
              {([
                { l: 'Export', view: 'analytics' as HeroView, icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg> },
                { l: 'API',    view: 'analytics' as HeroView, icon: <svg className="w-[15px] h-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg> },
              ] as const).map(t => (
                <button key={t.l} type="button" onClick={() => setActiveView(t.view)} className="flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] text-gray-500 dark:text-gray-400 bg-transparent border-0 w-full cursor-pointer text-left hover:bg-gray-50 dark:hover:bg-zinc-800/40 hover:text-gray-900 dark:hover:text-gray-100 transition-colors">
                  <span className="text-gray-400">{t.icon}</span>
                  <span>{t.l}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 mb-2 px-4"><div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Monitors</div></div>
            <div className="px-2 space-y-0.5">
              {heroMonitors.map(m => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setActiveView('monitors')}
                  className="flex items-center gap-2.5 px-3 py-[5px] rounded-[10px] text-[12px] text-gray-500 dark:text-gray-400 bg-transparent border-0 w-full cursor-pointer text-left hover:bg-gray-50 dark:hover:bg-zinc-800/40 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                >
                  <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                  <span className="flex-1 truncate">{m.name}</span>
                  <span className="text-[11px] font-mono tabular-nums text-gray-400">{m.sentiment}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inner screen — content area within the mockup chrome. Renders
            a different "page" depending on activeView, the way the real
            dashboard does it. */}
        <div className={`absolute ${mobile ? 'top-2 left-2 right-2 bottom-2' : 'top-2 left-[232px] right-2 bottom-2'} bg-bg rounded-[16px] overflow-hidden flex flex-col shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]`}>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-bg/80 backdrop-blur-sm border-b border-border min-w-0">
            <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">{VIEW_TITLE[activeView]}</h1>
            <div className="flex items-center gap-3">
              {headerAction[activeView] && (
                <button type="button" className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[11px] font-medium cursor-pointer hover:opacity-90 transition-opacity">
                  {headerAction[activeView]!.icon}
                  {headerAction[activeView]!.label}
                </button>
              )}
              <TimePills value={heroRange} onChange={setHeroRange} options={['24h','7d','30d']} />
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-[11px] font-medium text-gray-400">Live</span>
              </div>
            </div>
          </div>

          {/* Stats bar is only relevant on Overview — drop on other views
              so each "page" has its own dedicated layout. */}
          {activeView === 'overview' && (
            <StatsBar items={[
              { label: 'Monitors', value: 3 },
              { label: 'Polls', value: 15 },
              { label: 'Voices', value: '4,891' },
              { label: 'Arabic', value: 312 },
              { label: 'English', value: '4,579' },
              { label: 'Avg Sentiment', value: 44 },
            ]} />
          )}

          <div className="flex flex-1 min-h-0">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`flex-1 min-w-0 overflow-y-auto ${mobile ? 'p-2.5' : 'px-6 py-4'} space-y-5`}
            >

              {activeView === 'overview' && (
                <>
                  <div>
                    <SectionHeader label="Active Alerts" />
                    <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                      {heroAlerts.map((evt, i) => {
                        const isVelocity = evt.type === 'velocity_spike'
                        return (
                          <button
                            type="button"
                            onClick={() => setActiveView('alerts')}
                            key={i}
                            className={`flex items-center gap-3 px-4 py-2.5 text-[13px] w-full text-left bg-transparent border-0 cursor-pointer ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''} transition-colors duration-150 ${isVelocity ? 'bg-red-50/30 dark:bg-red-950/20 hover:bg-red-50/50' : 'hover:bg-gray-50/50 dark:hover:bg-zinc-800/50'}`}
                          >
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                            <span className="font-medium text-gray-900 dark:text-gray-100">{evt.label}</span>
                            <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                            <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <SectionHeader label="Top Movers — 24h" />
                    <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                      <table className="w-full table-fixed">
                        <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                          <th className="py-2 px-4 text-left">Poll</th>
                          <th className="py-2 px-2 text-left w-[60px]">Cat</th>
                          <th className="py-2 px-2 text-center w-[50px]">Voices</th>
                          <th className="py-2 px-2 w-[80px]">Sentiment</th>
                          <th className="py-2 px-2 text-center w-[50px]">Δ 24h</th>
                          <th className="py-2 px-2 w-[48px]" />
                        </tr></thead>
                        <tbody>{heroPolls.map((p, i) => (
                          <tr
                            key={i}
                            className="border-b border-gray-50 dark:border-zinc-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150 cursor-pointer"
                            onClick={() => setActiveView('polls')}
                          >
                            <td className="py-2.5 px-4"><div className="text-[13px] text-gray-900 dark:text-gray-100 font-medium truncate">{p.question}</div></td>
                            <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                            <td className="py-2.5 px-2 text-center text-[12px] font-semibold text-gray-700 dark:text-gray-300 tabular-nums">{p.voices.toLocaleString()}</td>
                            <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                            <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                            <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {activeView === 'monitors' && (
                <div>
                  <SectionHeader label={`${heroMonitors.length} active monitors`} />
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    {heroMonitors.map(m => (
                      <div key={m.name} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 hover:border-gray-200 dark:hover:border-zinc-700 transition-colors cursor-pointer">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                          <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate">{m.name}</span>
                        </div>
                        <div className="flex items-end justify-between mb-3">
                          <div>
                            <div className="text-[28px] font-bold tabular-nums leading-none text-gray-900 dark:text-gray-100">{m.sentiment}</div>
                            <div className="text-[10px] uppercase tracking-[0.06em] text-gray-400 mt-1">avg sentiment</div>
                          </div>
                          <DeltaBadge value={m.delta} />
                        </div>
                        <div className="h-8 mb-3"><Sparkline data={m.spark} /></div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                          <span>{m.polls} polls</span>
                          <span className="text-gray-300 dark:text-zinc-600">·</span>
                          <span className="tabular-nums">{m.voices.toLocaleString()} voices</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <SectionHeader label="Recent activity" />
                  <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                    {heroAlerts.map((evt, i) => (
                      <div key={i} className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''}`}>
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                        <span className="font-medium text-gray-900 dark:text-gray-100">{evt.monitor}</span>
                        <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.summary}</span>
                        <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeView === 'polls' && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    {['All', 'Technology', 'Economy', 'Environment'].map((f, i) => (
                      <button key={f} type="button" className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${i === 0 ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' : 'bg-bg-secondary text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}>{f}</button>
                    ))}
                    <span className="text-[11px] text-gray-400 ml-auto tabular-nums">{heroPolls.length} polls</span>
                  </div>
                  <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                    <table className="w-full table-fixed">
                      <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                        <th className="py-2 px-4 text-left">Poll</th>
                        <th className="py-2 px-2 text-left w-[80px]">Category</th>
                        <th className="py-2 px-2 text-center w-[60px]">Voices</th>
                        <th className="py-2 px-2 w-[100px]">Sentiment</th>
                        <th className="py-2 px-2 text-center w-[60px]">Δ 24h</th>
                        <th className="py-2 px-2 w-[60px]">Trend</th>
                      </tr></thead>
                      <tbody>{heroPolls.map((p, i) => (
                        <tr key={i} className="border-b border-gray-50 dark:border-zinc-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150 cursor-pointer">
                          <td className="py-2.5 px-4"><div className="text-[13px] text-gray-900 dark:text-gray-100 font-medium truncate">{p.question}</div></td>
                          <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                          <td className="py-2.5 px-2 text-center text-[12px] font-semibold text-gray-700 dark:text-gray-300 tabular-nums">{p.voices.toLocaleString()}</td>
                          <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                          <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                          <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeView === 'analytics' && (
                <div className="space-y-5">
                  <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.06em] text-gray-400 mb-1">Workspace sentiment · 30d</div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-[32px] font-bold tabular-nums leading-none text-gray-900 dark:text-gray-100">44</span>
                          <DeltaBadge value={-2.1} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span>Civic Lab</span>
                      </div>
                    </div>
                    {/* Inline analytics line chart */}
                    <div className="h-[150px] relative">
                      <svg viewBox={`0 0 ${sentTrend.length * 10} 100`} preserveAspectRatio="none" className="w-full h-full">
                        <defs>
                          <linearGradient id="hero-analytics-fill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <polyline
                          fill="url(#hero-analytics-fill)"
                          stroke="none"
                          points={[...sentTrend.map((v, i) => `${i * 10},${100 - v}`), `${(sentTrend.length - 1) * 10},100`, `0,100`].join(' ')}
                        />
                        <polyline
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="1.5"
                          vectorEffect="non-scaling-stroke"
                          points={sentTrend.map((v, i) => `${i * 10},${100 - v}`).join(' ')}
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { l: 'Voices ingested', v: '4,891', d: 12.3 },
                      { l: 'Avg velocity',     v: '+0.8/hr', d: 4.6 },
                      { l: 'Top platform',     v: 'X · 41%', d: 0 },
                      { l: 'Polarization',     v: 'Stable', d: 0 },
                    ].map(s => (
                      <div key={s.l} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-3">
                        <div className="text-[10px] uppercase tracking-[0.06em] text-gray-400 mb-1">{s.l}</div>
                        <div className="flex items-baseline gap-2">
                          <div className="text-[16px] font-semibold tabular-nums text-gray-900 dark:text-gray-100">{s.v}</div>
                          {s.d !== 0 && <DeltaBadge value={s.d} />}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeView === 'alerts' && (
                <div className="space-y-5">
                  <div>
                    <SectionHeader label="Recent events" />
                    <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                      {heroAlerts.map((evt, i) => {
                        const isVelocity = evt.type === 'velocity_spike'
                        return (
                          <div key={i} className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''} ${isVelocity ? 'bg-red-50/30 dark:bg-red-950/20' : ''}`}>
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                            <span className="font-medium text-gray-900 dark:text-gray-100">{evt.label}</span>
                            <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                            <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <SectionHeader label="Alert rules" />
                    <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                      {heroAlertRules.map((r, i) => (
                        <div key={i} className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''}`}>
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${r.enabled ? 'bg-blue-500' : 'bg-gray-300 dark:bg-zinc-700'}`} />
                          <span className="font-medium text-gray-900 dark:text-gray-100">{r.rule}</span>
                          <span className="text-gray-400 text-[12px] truncate">{r.monitor}</span>
                          <span className="text-[11px] text-gray-400 ml-auto">last fired {r.last_fired}</span>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${r.enabled ? 'bg-blue-50 dark:bg-blue-950 text-blue-500 border border-blue-100 dark:border-blue-800' : 'bg-gray-50 dark:bg-zinc-800 text-gray-400 border border-gray-100 dark:border-zinc-700'}`}>
                            {r.enabled ? 'ON' : 'OFF'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>

            {showVoiceFeed && (
              <div className="w-[340px] flex-shrink-0 border-l border-border flex flex-col">
                <div className="sticky top-0 px-5 py-3 bg-bg/80 backdrop-blur-sm border-b border-border z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Voice Feed ({heroVoices.length})</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-500 border border-blue-100 dark:border-blue-800">عربي 312</span>
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-50 dark:bg-zinc-800 text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-zinc-700">EN {heroVoices.length}</span>
                    </div>
                  </div>
                </div>
                <div className="flex-1 overflow-hidden px-5">
                  {heroVoices.map((v, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveView('polls')}
                      className="block w-full text-left bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <DashboardVoiceCard voice={v} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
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

function MonitorSnippet() {
  const { mobile } = useScreen()
  const [timeRange, setTimeRange] = useState('30d')
  const [selectedPoll, setSelectedPoll] = useState<string | null>(null)
  const monitorVoices = DEMO_VOICES.slice(0, 3)

  return (
    <MockupFrame>
      <div className="flex flex-col h-full">
        <div className="sticky top-0 z-10 flex items-center gap-3 px-6 py-3.5 bg-bg-secondary/80 backdrop-blur-sm border-b border-border min-w-0">
          <span className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
          <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: '#14B8A6' }} />
          <span className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Climate & Environment</span>
          {!mobile && <span className="text-[12px] text-gray-400 truncate min-w-0">Tracking sentiment across climate, energy, and environmental policy</span>}
          <div className="ml-auto shrink-0"><TimePills value={timeRange} onChange={setTimeRange} /></div>
        </div>

        <div className={`grid ${mobile ? 'grid-cols-2' : 'grid-cols-4'} gap-3 px-6 py-3`}>
          {[{ l: 'Polls Tracked', v: '4' }, { l: 'Total Voices', v: '2,350' }, { l: 'Avg Sentiment', v: '46' }, { l: 'Sources', v: '4 Platforms' }].map(s => (
            <div key={s.l} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3 min-w-0">
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">{s.l}</div>
              <div className="text-[18px] font-semibold text-gray-900 dark:text-gray-100 mt-0.5 truncate">{s.v}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-1 min-h-0">
          <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4 space-y-5">
            <div><SectionHeader label="Tracked Polls" />
            <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden"><table className="w-full table-fixed">
              <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                <th className="py-2 px-4 text-left">Poll</th><th className="py-2 px-2 w-[56px]">Cat</th><th className="py-2 px-2 w-[80px]">Sentiment</th>
                <th className="py-2 px-2 text-right w-[56px]">Voices</th><th className="py-2 px-2 text-center w-[48px]">Vel</th><th className="py-2 px-2 text-center w-[44px]">Δ</th><th className="py-2 px-2 w-[48px]" />
              </tr></thead>
              <tbody>{MONITOR_POLLS.map(p => (
                <tr key={p.id} onClick={() => setSelectedPoll(selectedPoll === p.id ? null : p.id)} className={`border-b border-gray-50 dark:border-zinc-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150 cursor-pointer ${selectedPoll === p.id ? 'bg-blue-50/40 dark:bg-blue-950/20 ring-1 ring-inset ring-blue-200/50 dark:ring-blue-800/30' : ''}`}>
                  <td className="py-2.5 px-4"><div className="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">{p.question}</div></td>
                  <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                  <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                  <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                  <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                </tr>
              ))}</tbody>
            </table></div></div>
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
      </div>
    </MockupFrame>
  )
}

const PLATFORM_META: Record<string, { label: string; icon: string; bg: string; color: string }> = {
  X: { label: 'X', icon: '𝕏', bg: '#E7E7E7', color: '#000' },
  Reddit: { label: 'Reddit', icon: 'r/', bg: '#FF4500', color: '#fff' },
}

const STANCE_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  Critical: { color: '#EF4444', bg: 'rgba(239,68,68,0.06)', border: 'rgba(239,68,68,0.15)' },
  Supportive: { color: '#2563EB', bg: 'rgba(37,99,235,0.06)', border: 'rgba(37,99,235,0.18)' },
  Neutral: { color: '#6B7280', bg: 'rgba(107,114,128,0.06)', border: 'rgba(107,114,128,0.15)' },
  Divided: { color: '#F59E0B', bg: 'rgba(245,158,11,0.06)', border: 'rgba(245,158,11,0.15)' },
}

function VoicesSnippet() {
  const [stanceFilter, setStanceFilter] = useState('All')
  const [selected, setSelected] = useState(0)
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

  return (
    <div className="relative">
      <MockupFrame>
        <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center gap-3 mb-2.5">
            <span className="text-gray-400 shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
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
        {/* Tab strip — scrolls horizontally on narrow viewports so the
            mockup never overflows its frame. */}
        <div className="flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {['Insights', 'Voices', 'Breakdown', 'Sources'].map((t, i) => (
            <button key={t} className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-colors duration-150 whitespace-nowrap ${i === 1 ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white' : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
              {t}{t === 'Voices' && <span className="text-[10px] text-gray-400 ml-0.5">({voices.length})</span>}
            </button>
          ))}
        </div>
        <div className="px-6 py-4 max-w-[960px] mx-auto w-full">
          <div className="flex items-center gap-1.5 mb-4 flex-wrap">
            <button onClick={() => setStanceFilter('All')} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 ${stanceFilter === 'All' ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-zinc-700'}`}>All {voices.length}</button>
            {Object.entries(stanceCounts).map(([stance, count]) => {
              const s = STANCE_STYLES[stance]!
              return <button key={stance} onClick={() => setStanceFilter(stanceFilter === stance ? 'All' : stance)} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 border ${stanceFilter === stance ? 'ring-2 ring-offset-1 ring-gray-300 dark:ring-zinc-600' : ''}`} style={{ backgroundColor: s.bg, color: s.color, borderColor: s.border }}>{stance} {count}</button>
            })}
          </div>
          <div className="divide-y divide-gray-100 dark:divide-zinc-800">
            {filtered.map((v, i) => {
              const meta = PLATFORM_META[v.platform]
              const sStyle = STANCE_STYLES[v.stance] ?? STANCE_STYLES.Neutral!
              const globalIdx = voices.indexOf(v)
              const sm = summaries[globalIdx]
              return (
                <div key={i} onClick={() => setSelected(globalIdx)} className={`py-3.5 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 -mx-2 px-2 rounded-lg transition-colors duration-150 group ${globalIdx === selected ? 'bg-gray-50/60 dark:bg-zinc-800/40' : ''}`}>
                  <div className="flex items-start gap-3">
                    {meta && <span className="flex items-center justify-center h-7 w-7 rounded-full text-[9px] font-bold shrink-0 mt-0.5" style={{ backgroundColor: meta.bg, color: meta.color }}>{meta.icon}</span>}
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
        </div>
      </MockupFrame>
      <div className="absolute top-12 -right-4 sm:right-[-40px] w-[320px] sm:w-[400px] rounded-[12px] bg-bg-secondary border border-border overflow-hidden z-10 hidden lg:block" style={{ boxShadow: '0 8px 30px -4px rgba(0,0,0,0.1), 0 2px 6px rgba(0,0,0,0.04)' }}>
        <div className="px-5 pt-5 pb-3 border-b border-gray-100 dark:border-zinc-800"><div className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">Voice Detail</div></div>
        <div className="px-5 py-4 space-y-4">
          <div className="flex items-center gap-1.5 text-[12px]">
            <span className="font-semibold text-gray-800 dark:text-gray-200">{sel.platform}</span><span className="text-gray-300 dark:text-gray-600">&middot;</span><span className="text-gray-500 dark:text-gray-400">{sel.source}</span>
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
            <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Platform</span><span className="text-gray-700 dark:text-gray-300 font-medium">{sel.platform}</span></div>
            <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Topic</span><span className="text-gray-700 dark:text-gray-300 font-medium line-clamp-2">{sel.topic}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InsightsSnippet() {
  // Section 03 leads with the nuclear-energy poll so this section
  // demonstrates a different debate than Section 01 (AI jobs) and 02
  // (remote work).
  const leadPoll = DEMO_POLLS.find(p => p.id === 'nuclear') ?? MONITOR_POLLS[0]!
  return (
    <MockupFrame>
      <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
        <div className="flex items-center gap-3 mb-2.5">
          <span className="text-gray-400 shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
          <CategoryPill cat={leadPoll.category} />
        </div>
        <h1 className="text-[16px] font-semibold text-gray-900 dark:text-gray-100 leading-snug max-w-[960px]">{leadPoll.question}</h1>
      </div>
      {/* Tab strip — scrolls horizontally on narrow viewports. */}
      <div className="flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {['Insights', 'Voices', 'Breakdown', 'Sources'].map((t, i) => (
          <button key={t} className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-colors duration-150 whitespace-nowrap ${i === 0 ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white' : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="px-6 py-5 max-w-[960px] mx-auto w-full space-y-7">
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
            {[
              { name: 'Climate urgency', count: 280, desc: 'Nuclear framed as essential to hit decarbonization targets without grid scarcity', sentiment: 'positive' },
              { name: 'Waste storage problem', count: 210, desc: 'Spent-fuel disposal and long-horizon liability remain the dominant critical thread', sentiment: 'negative' },
              { name: 'Cost of new reactors', count: 175, desc: 'Vogtle, Hinkley Point, and EPR program overruns cited as proof of unmanageable economics', sentiment: 'negative' },
              { name: 'Energy security', count: 160, desc: 'Post-Ukraine framing: domestic baseload as strategic insulation from gas markets', sentiment: 'positive' },
            ].map(theme => {
              const sentColor = theme.sentiment === 'positive' ? '#2563EB' : '#EF4444'
              return (
                <div key={theme.name} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3.5 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150">
                  <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                    <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">{theme.name}</span>
                    <span className="text-[10px] font-mono tabular-nums text-gray-400 shrink-0">{theme.count} voices</span>
                  </div>
                  <p className="text-[12px] text-gray-500 dark:text-gray-400 leading-[1.5] mb-2 line-clamp-3">{theme.desc}</p>
                  <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: `${sentColor}10`, color: sentColor, border: `1px solid ${sentColor}20` }}>{theme.sentiment}</span>
                </div>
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
      </div>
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
  const [ruleMonitor, setRuleMonitor] = useState('Tech & Innovation')
  const [ruleThreshold, setRuleThreshold] = useState('')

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
    { type: 'velocity_spike',     monitor: 'Tech & Innovation', summary: '"AI job displacement" sentiment dropped 4.1pts in 6 hours',          time: '2h ago' },
    { type: 'polarization_shift', monitor: 'Climate & Env',     summary: '"Nuclear energy" voices split 50/50 between Supportive and Critical', time: '8h ago' },
    { type: 'sentiment_flip',     monitor: 'Global Economy',    summary: '"Remote work" received 3x normal voice volume',                        time: '1d ago' },
  ]
  const resolved = [
    { type: 'sentiment_flip', monitor: 'Tech & Innovation', summary: '"Social media harm" flipped from Supportive to Critical', time: '3d ago' },
  ]
  const rules = [
    { type: 'velocity_spike',     monitor: 'All monitors',       threshold: 200, created: '12d' },
    { type: 'sentiment_flip',     monitor: 'Tech & Innovation',  threshold: 5,   created: '8d'  },
    { type: 'polarization_shift', monitor: 'Climate & Env',      threshold: 45,  created: '4d'  },
  ]

  const FRAME_H = 460

  return (
    <MockupFrame>
      {/* `relative` so the New-Rule dialog can be positioned absolutely
          inside this frame instead of escaping to the document. */}
      <div className="relative flex flex-col" style={{ height: FRAME_H }}>
        {/* Header — mirrors the real PageHeader (sticky, blurred). */}
        <div className="flex items-center justify-between gap-4 px-6 py-3.5 bg-bg-secondary/80 backdrop-blur-sm border-b border-border min-w-0 shrink-0">
          <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Alerts</h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900">
              {(['events', 'rules'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-colors duration-150 capitalize ${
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
              className="flex items-center gap-1.5 px-3 py-[7px] rounded-[10px] bg-gray-900 dark:bg-white text-white dark:text-black text-[13px] font-medium hover:opacity-90 transition-opacity"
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
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {tab === 'events' ? (
            <>
              <section>
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Active ({active.length})</div>
                <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                  {active.map((evt, i) => {
                    const isVelocity = evt.type === 'velocity_spike'
                    return (
                      <div
                        key={i}
                        className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''} transition-colors duration-150 ${
                          isVelocity
                            ? 'bg-red-50/30 dark:bg-red-950/20 hover:bg-red-50/50 dark:hover:bg-red-950/30'
                            : 'hover:bg-gray-50/50 dark:hover:bg-zinc-800/30'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                        <span className="font-medium text-gray-900 dark:text-gray-100">{TYPE_LABEL[evt.type]}</span>
                        <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                        <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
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
                    <tr key={i} className="border-b border-gray-50 dark:border-zinc-900 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors">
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
        </div>

        {/* Contained Create Alert Rule dialog. Lives inside the mockup
            frame (absolute) instead of the document so the frame size
            never changes. Form fields and Coming-soon pill mirror the
            real product (alerts-client.tsx). */}
        {dialogOpen && (
          <>
            <div
              className="absolute inset-0 z-20 bg-black/30 dark:bg-black/55"
              onClick={() => setDialogOpen(false)}
            />
            <div className="absolute inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
              <div className="pointer-events-auto w-full max-w-[380px] rounded-[16px] bg-bg-secondary border border-border shadow-2xl">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800">
                  <h2 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">Create Alert Rule</h2>
                  <button
                    type="button"
                    onClick={() => setDialogOpen(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1 -mr-1"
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
                        <option>Tech &amp; Innovation</option>
                        <option>Climate &amp; Environment</option>
                        <option>Global Economy</option>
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
                    <button type="button" onClick={() => setDialogOpen(false)} className="rounded-[10px] px-3 py-2 text-[13px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors">Cancel</button>
                    <button type="submit" disabled className="rounded-[10px] px-3 py-2 text-[13px] font-medium text-white bg-gray-900 dark:bg-white dark:text-black opacity-50 cursor-not-allowed">Create</button>
                    <span className="ml-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-400">Coming soon</span>
                  </div>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
    </MockupFrame>
  )
}

function ExportSnippet() {
  const [selected, setSelected] = useState<Set<string>>(new Set(['ai-jobs', 'remote']))
  const [format, setFormat] = useState('csv')
  const [copied, setCopied] = useState(false)
  const [schedules, setSchedules] = useState([
    { label: 'Weekly sentiment digest', detail: 'PDF, Mondays', on: true },
    { label: 'Daily data dump', detail: 'JSON, webhook', on: false },
  ])
  function togglePoll(id: string) { setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n }) }
  function toggleSchedule(label: string) { setSchedules(prev => prev.map(s => s.label === label ? { ...s, on: !s.on } : s)) }

  return (
    <MockupFrame>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-bg-secondary/80 backdrop-blur-sm border-b border-border min-w-0">
        <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Export</h1>
      </div>
      <div className="px-6 py-4 space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center gap-2"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">Quick Export</span></div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-gray-700 dark:text-gray-300">Polls</span><button onClick={() => setSelected(selected.size === DEMO_POLLS.length ? new Set() : new Set(DEMO_POLLS.map(p => p.id)))} className="text-[11px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">{selected.size === DEMO_POLLS.length ? 'Deselect all' : 'Select all'}</button></div>
              <div className="rounded-[10px] border border-gray-200 dark:border-zinc-700 p-2.5 space-y-2">
                {DEMO_POLLS.map(p => (
                  <label key={p.id} className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => togglePoll(p.id)} className="w-4 h-4 rounded border-gray-300 dark:border-zinc-600 text-gray-900 focus:ring-gray-500" />
                    <span className="text-[13px] text-gray-600 dark:text-gray-300">{p.question}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-gray-700 dark:text-gray-300">Format</span>
              <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900 w-fit">
                {['csv', 'json', 'pdf'].map(f => (
                  <button key={f} onClick={() => setFormat(f)} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 uppercase ${format === f ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}>{f}</button>
                ))}
              </div>
            </div>
            <button type="button" className="flex items-center justify-center gap-1.5 w-full py-[8px] rounded-[10px] bg-gray-900 dark:bg-white text-white dark:text-black text-[13px] font-medium hover:opacity-90 transition-opacity">
              Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''}` : ''} {selected.size > 0 && <span className="text-[10px] uppercase opacity-60">{format}</span>}
            </button>
          </div>
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center gap-2"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">Scheduled Reports</span></div>
            {schedules.map(s => (
              <div key={s.label} className="flex items-center justify-between rounded-[10px] border border-gray-200 dark:border-zinc-700 p-3">
                <div><p className="text-[13px] font-medium text-gray-900 dark:text-gray-100">{s.label}</p><p className="text-[11px] text-gray-400">{s.detail}</p></div>
                <button type="button" onClick={() => toggleSchedule(s.label)} className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${s.on ? 'bg-blue-500' : 'bg-gray-200 dark:bg-zinc-700'}`}>
                  <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${s.on ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
            <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 mt-2">
              <div className="flex items-center gap-2 mb-3"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">API Access</span></div>
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">Production key</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[12px] font-mono text-gray-500 bg-gray-50 dark:bg-zinc-900 rounded-lg px-3 py-2 border border-gray-100 dark:border-zinc-800 truncate">saut_live_pk_••••••••••••</code>
                  <button onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors duration-150 shrink-0">{copied ? 'Copied!' : 'Copy'}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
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

function SpecsPanel({ specKey, onClose }: { specKey: string | null; onClose: () => void }) {
  const spec = specKey ? SPECS[specKey] : null
  return (
    <>
      {specKey && <div className="fixed inset-0 z-50 bg-black/20 dark:bg-black/40 backdrop-blur-[2px]" onClick={onClose} />}
      <motion.div
        className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-[420px] bg-bg-secondary border-l border-border shadow-2xl flex flex-col"
        initial={{ x: '100%' }}
        animate={{ x: specKey ? 0 : '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      >
        {spec && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <span className="text-[12px] font-mono text-gray-400 tabular-nums">{specKey}</span>
                <span className="text-[15px] font-semibold text-gray-900 dark:text-gray-100">{spec.title}</span>
              </div>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <p className="text-[14px] text-gray-600 dark:text-gray-300 leading-relaxed">{spec.description}</p>
              <div>
                <h4 className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-3">Capabilities</h4>
                <div className="space-y-2.5">
                  {spec.details.map((d, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-zinc-600 shrink-0" />
                      <span className="text-[13px] text-gray-700 dark:text-gray-300 leading-snug">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </>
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
