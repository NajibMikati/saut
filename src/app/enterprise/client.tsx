'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'

const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const MONO = "'SF Mono', 'Fira Code', 'Fira Mono', Menlo, monospace"
const ease = [0.25, 0.1, 0.25, 1] as const

/* ─── Responsive Hook ─── */

function useScreen() {
  const [width, setWidth] = useState(1200)
  useEffect(() => {
    const update = () => setWidth(window.innerWidth)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return { mobile: width < 768, tablet: width >= 768 && width < 1024 }
}

/* ─── Tech Specs Data ─── */
interface TechSpec {
  number: string
  title: string
  overview: string
  details?: { label: string; value: string }[]
  visual?: 'chart' | 'feed' | 'board' | 'pipeline' | 'dashboard'
}

const TECH_SPECS: Record<string, TechSpec> = {
  '1.1': {
    number: '1.1', title: 'SAUT Agent',
    overview: 'An autonomous AI agent that monitors social channels, ingests trending conversations, and auto-generates sentiment polls with source attribution.',
    details: [
      { label: 'Channels', value: 'Reddit, X, YouTube, News RSS' },
      { label: 'Auto-triage', value: 'Routes polls by region, topic, and urgency' },
      { label: 'Scheduling', value: 'Configurable cron intervals per workspace' },
    ],
    visual: 'pipeline',
  },
  '1.2': { number: '1.2', title: 'Triage', overview: 'Incoming poll requests and social signals are automatically scored, categorized, and routed to the correct workspace queue.', details: [{ label: 'Scoring', value: 'Engagement velocity + source diversity' }, { label: 'Routing', value: 'Region-based and topic-based rules' }] },
  '1.3': { number: '1.3', title: 'Source Requests', overview: 'Surface and track external source requests from partner organizations — media outlets, government agencies, and research institutions can request sentiment coverage on specific topics.' },
  '1.4': { number: '1.4', title: 'SAUT Asks', overview: 'Allow stakeholders to submit sentiment questions directly. Requests are parsed, validated, and queued for automated poll creation.' },
  '2.1': { number: '2.1', title: 'Projects', overview: 'Organize sentiment campaigns into projects. Each project groups related polls, tracks progress, and provides rollup analytics for a focused topic or event.' },
  '2.2': { number: '2.2', title: 'Documents', overview: 'Collaborative documents for planning sentiment campaigns, writing analysis briefs, and sharing methodology notes with your team.' },
  '2.3': { number: '2.3', title: 'Initiatives', overview: 'High-level strategic objectives that span multiple projects. Track long-term sentiment coverage goals across regions, topics, or client mandates.' },
  '2.4': { number: '2.4', title: 'Visual Planning', overview: 'Timeline and board views for planning poll schedules, coordinating coverage windows, and visualizing sentiment campaigns across your workspace.', visual: 'board' },
  '3.1': { number: '3.1', title: 'Issues', overview: 'Track every task in the sentiment pipeline — from source ingestion failures to poll quality reviews. Assign, prioritize, and close with full audit trails.' },
  '3.2': { number: '3.2', title: 'Agents', overview: 'Deploy AI agents that handle end-to-end poll operations: source collection, voice extraction, sentiment scoring, and trend detection — all autonomously.' },
  '3.3': { number: '3.3', title: 'SAUT MCP', overview: 'The SAUT Model Context Protocol server exposes your workspace data to AI coding tools, enabling agents to create polls, query sentiment, and manage campaigns programmatically.' },
  '3.4': { number: '3.4', title: 'Pipeline Automations', overview: 'Automate the data pipeline with configurable triggers: auto-publish polls when quality thresholds are met, notify teams on sentiment spikes, and sync results to external dashboards.' },
  '3.5': { number: '3.5', title: 'Cycles', overview: 'Time-boxed iteration cycles for your sentiment operations team. Plan coverage sprints, track throughput, and review cycle-over-cycle improvement.' },
  '5.1': {
    number: '5.1', title: 'Pulse',
    overview: 'A centralized feed of project and campaign updates that provides visibility into ongoing sentiment work across a workspace, with full updates available in-app and summarized delivery via notifications.',
    details: [
      { label: 'Feed', value: 'Central feed of project and campaign updates, including For Me, Recent, Popular, and custom feeds' },
      { label: 'Digest', value: 'Daily or weekly AI summary delivered to your inbox' },
      { label: 'Pulse Audio', value: 'Text-to-speech playback of summarized Pulse updates' },
    ],
    visual: 'feed',
  },
  '5.2': { number: '5.2', title: 'Insights', overview: 'Real-time analytics across SAUT sentiment data, allowing teams to analyze opinion patterns, response velocity, and regional breakdowns.', details: [{ label: 'Measures', value: 'Poll count, response velocity, sentiment drift, engagement score' }, { label: 'Dimensions', value: 'Region, topic, source, time range' }], visual: 'chart' },
  '5.3': { number: '5.3', title: 'Dashboards', overview: 'Customizable dashboards that aggregate sentiment metrics, poll performance, and campaign health into visual overviews for your team and stakeholders.', visual: 'dashboard' },
}

/* ─── Shared ─── */

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 28 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, ease, delay }}>
      {children}
    </motion.div>
  )
}

/* ─── Spec Visual Placeholders (light theme) ─── */

function SpecVisualChart() {
  const dots = Array.from({ length: 40 }, (_, i) => ({ x: 8 + (i / 39) * 84, y: 20 + Math.sin(i * 0.4) * 15 + Math.random() * 20 }))
  return (
    <svg viewBox="0 0 100 60" style={{ width: '100%', height: 180 }}>
      <line x1="8" y1="55" x2="92" y2="55" stroke="#E0E0E0" strokeWidth="0.5" />
      <line x1="8" y1="5" x2="8" y2="55" stroke="#E0E0E0" strokeWidth="0.5" />
      {[15, 25, 35, 45].map(y => <line key={y} x1="8" y1={y} x2="92" y2={y} stroke="#F0F0F0" strokeWidth="0.3" />)}
      {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={1.2} fill="#8a8f98" opacity={0.4 + Math.random() * 0.5} />)}
      {['Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026'].map((label, i) => <text key={label} x={8 + i * 28} y={59} fontSize="2.5" fill="#8a8f98" fontFamily={MONO}>{label}</text>)}
    </svg>
  )
}

function SpecVisualFeed() {
  const items = [
    { dot: '#22C55E', title: 'Campaign update published', time: '2m ago' },
    { dot: '#3B82F6', title: 'New poll reached 100 votes', time: '14m ago' },
    { dot: '#F59E0B', title: 'Sentiment spike detected', time: '1h ago' },
    { dot: '#9CA3AF', title: 'Weekly digest sent', time: '3h ago' },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {items.map((item, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: i < items.length - 1 ? '1px solid #F0F0F0' : 'none' }}>
          <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: item.dot, flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: '#374151', fontFamily: FONT, flex: 1 }}>{item.title}</span>
          <span style={{ fontSize: 11, color: '#9CA3AF', fontFamily: MONO, flexShrink: 0 }}>{item.time}</span>
        </div>
      ))}
    </div>
  )
}

function SpecVisualBoard() {
  const cols = [
    { title: 'Backlog', count: 4, color: '#9CA3AF' },
    { title: 'In Progress', count: 2, color: '#3B82F6' },
    { title: 'Live', count: 6, color: '#22C55E' },
    { title: 'Closed', count: 3, color: '#D1D5DB' },
  ]
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {cols.map(col => (
        <div key={col.title} style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col.color }} />
            <span style={{ fontSize: 10, fontWeight: 600, color: '#9CA3AF', fontFamily: FONT, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{col.title}</span>
          </div>
          {Array.from({ length: Math.min(col.count, 3) }).map((_, i) => <div key={i} style={{ height: 28, borderRadius: 4, backgroundColor: '#F5F5F7', marginBottom: 4, border: '1px solid #EBEBED' }} />)}
        </div>
      ))}
    </div>
  )
}

function SpecVisualPipeline() {
  const steps = ['Ingest', 'Score', 'Triage', 'Publish']
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {steps.map((step, i) => (
        <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
          <div style={{ flex: 1, height: 36, borderRadius: 6, backgroundColor: '#F5F5F7', border: '1px solid #EBEBED', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: '#6B7280', fontFamily: FONT }}>{step}</span>
          </div>
          {i < steps.length - 1 && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M4 2l4 4-4 4" stroke="#D1D5DB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </div>
      ))}
    </div>
  )
}

function SpecVisualDashboard() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {['Polls Active', 'Avg Velocity', 'Sources'].map(label => (
          <div key={label} style={{ flex: 1, height: 52, borderRadius: 6, backgroundColor: '#F5F5F7', border: '1px solid #EBEBED', padding: '8px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 9, color: '#9CA3AF', fontFamily: MONO, textTransform: 'uppercase' }}>{label}</span>
            <span style={{ fontSize: 16, fontWeight: 600, color: '#374151', fontFamily: FONT }}>—</span>
          </div>
        ))}
      </div>
      <div style={{ height: 80, borderRadius: 6, backgroundColor: '#F5F5F7', border: '1px solid #EBEBED' }} />
    </div>
  )
}

function SpecVisual({ type }: { type?: TechSpec['visual'] }) {
  if (!type) return null
  return (
    <div style={{ marginTop: 24, padding: 16, borderRadius: 10, backgroundColor: '#FAFAFA', border: '1px solid #EBEBED' }}>
      {type === 'chart' && <SpecVisualChart />}
      {type === 'feed' && <SpecVisualFeed />}
      {type === 'board' && <SpecVisualBoard />}
      {type === 'pipeline' && <SpecVisualPipeline />}
      {type === 'dashboard' && <SpecVisualDashboard />}
    </div>
  )
}

/* ─── Floating Tech Specs Panel ─── */

function TechSpecsSidebar({ spec, onClose, mobile }: { spec: TechSpec | null; onClose: () => void; mobile: boolean }) {
  return (
    <AnimatePresence>
      {spec && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 50, backgroundColor: 'rgba(0,0,0,0.12)', backdropFilter: 'blur(4px)' }} />
          <motion.aside
            initial={mobile ? { opacity: 0, y: '100%' } : { opacity: 0, x: 40, scale: 0.97 }}
            animate={mobile ? { opacity: 1, y: 0 } : { opacity: 1, x: 0, scale: 1 }}
            exit={mobile ? { opacity: 0, y: '100%' } : { opacity: 0, x: 40, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            style={{
              position: 'fixed',
              ...(mobile
                ? { left: 0, right: 0, bottom: 0, top: 60, borderRadius: '16px 16px 0 0', width: '100%' }
                : { top: 16, right: 16, bottom: 16, width: 420, maxWidth: 'calc(100vw - 32px)', borderRadius: 16 }),
              zIndex: 51,
              backgroundColor: '#fff',
              border: '1px solid rgba(0,0,0,0.06)',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.03), 0 8px 40px -8px rgba(0,0,0,0.12), 0 24px 72px -16px rgba(0,0,0,0.08)',
              display: 'flex', flexDirection: 'column', overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #F0F0F0', flexShrink: 0 }}>
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9CA3AF', fontFamily: MONO }}>Tech Specs</span>
              <button onClick={onClose} aria-label="Close" style={{ background: '#F5F5F7', border: '1px solid #EBEBED', borderRadius: 6, cursor: 'pointer', padding: '3px 7px', color: '#9CA3AF', fontSize: 12, lineHeight: 1, display: 'flex', alignItems: 'center' }}>✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 20px 40px' }}>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08 }}>
                <span style={{ fontSize: 13, color: '#9CA3AF', fontFamily: FONT }}>{spec.number}</span>
                <h3 style={{ fontSize: mobile ? 24 : 28, fontWeight: 600, letterSpacing: '-0.6px', lineHeight: 1.15, color: '#111', fontFamily: FONT, margin: '4px 0 0' }}>{spec.title}</h3>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15 }}>
                <h4 style={{ fontSize: 13, fontWeight: 600, color: '#111', fontFamily: FONT, margin: '28px 0 8px' }}>Overview</h4>
                <p style={{ fontSize: 13, lineHeight: '21px', color: '#6B7280', fontFamily: FONT, margin: 0 }}>{spec.overview}</p>
              </motion.div>
              {spec.details && spec.details.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.22 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 600, color: '#111', fontFamily: FONT, margin: '28px 0 12px' }}>Formats</h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: FONT, fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #F0F0F0' }}>
                        <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: 600, color: '#9CA3AF', fontSize: 12 }}>Format</th>
                        <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: 600, color: '#9CA3AF', fontSize: 12 }}>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {spec.details.map(d => (
                        <tr key={d.label} style={{ borderBottom: '1px solid #F8F8F8' }}>
                          <td style={{ padding: '10px 16px 10px 0', color: '#111', fontWeight: 500, whiteSpace: 'nowrap', verticalAlign: 'top' }}>{d.label}</td>
                          <td style={{ padding: '10px 0', color: '#6B7280', lineHeight: '20px' }}>{d.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
                <SpecVisual type={spec.visual} />
              </motion.div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/* ─── Nav ─── */

function Nav() {
  const { mobile } = useScreen()
  return (
    <header style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 40, backgroundColor: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, paddingLeft: mobile ? 16 : 24, paddingRight: mobile ? 16 : 24 }}>
        <Link href="/" style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
          <Logo variant="full" />
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: mobile ? 8 : 12 }}>
          <SignedOut>
            <SignInButton>
              <button style={{ fontSize: 14, color: 'rgba(10,10,10,0.7)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT }}>Log in</button>
            </SignInButton>
            <SignUpButton>
              <button style={{ fontSize: 14, fontWeight: 500, color: '#fff', backgroundColor: '#000', borderRadius: 9999, padding: '8px 16px', border: 'none', cursor: 'pointer', fontFamily: FONT }}>Sign up</button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link href="/create" style={{ fontSize: 14, fontWeight: 500, color: '#fff', backgroundColor: '#000', borderRadius: 9999, padding: '8px 16px', textDecoration: 'none', fontFamily: FONT }}>Create</Link>
            <UserButton appearance={{ elements: { avatarBox: 'h-8 w-8' } }} />
          </SignedIn>
        </div>
      </div>
      <div style={{ height: 1, width: '100%', backgroundColor: '#E5E7EB' }} />
    </header>
  )
}

/* ─── Hero ─── */

function HeroProductMockup() {
  const { mobile } = useScreen()
  return (
    <div style={{ backgroundColor: '#090a0b', borderRadius: mobile ? 8 : 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{ backgroundColor: '#101112', borderRadius: mobile ? 8 : 12, overflow: 'hidden', position: 'relative', aspectRatio: '1320 / 720' }}>
        {!mobile && (
          <div style={{ position: 'absolute', top: 8, left: 8, bottom: 8, width: 224, display: 'flex', flexDirection: 'column', gap: 4, padding: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', borderRadius: 4 }}>
              <div style={{ width: 20, height: 20, borderRadius: 4, backgroundColor: '#1a1b1d' }} />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>SAUT</span>
            </div>
            {['Dashboard', 'Live Polls', 'Sentiment', 'Analytics', 'Reports', 'Integrations', 'Settings'].map((item, i) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 6, backgroundColor: i === 0 ? 'rgba(255,255,255,0.04)' : 'transparent', opacity: 0.8 }}>
                <div style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: '#2a2b2d' }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: i === 0 ? '#D0D6E0' : '#62666D', fontFamily: FONT }}>{item}</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ position: 'absolute', top: 8, left: mobile ? 8 : 240, right: 8, bottom: 8, backgroundColor: '#121314', borderRadius: 7, border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
          <div style={{ height: 44, borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', paddingLeft: mobile ? 12 : 24 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>Sentiment Dashboard</span>
          </div>
          <div style={{ padding: mobile ? 12 : 24, display: 'flex', flexDirection: 'column', gap: mobile ? 8 : 16 }}>
            <div style={{ fontSize: mobile ? 14 : 20, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>[Dashboard placeholder]</div>
            <div style={{ display: 'flex', gap: mobile ? 6 : 12 }}>
              {[1, 2, 3].map(n => <div key={n} style={{ flex: 1, height: mobile ? 60 : 120, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} />)}
            </div>
            {!mobile && <div style={{ height: 200, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }} />}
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
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} style={{ fontSize: mobile ? 40 : 64, fontWeight: 600, lineHeight: mobile ? '44px' : '64px', letterSpacing: mobile ? '-0.8px' : '-1.41px', color: '#000', margin: 0, fontFamily: FONT }}>
          Sentiment intelligence
          <br />
          for teams and organizations
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.1 }} style={{ marginTop: mobile ? 16 : 20, fontSize: mobile ? 14 : 15, lineHeight: '24px', letterSpacing: '-0.17px', color: '#8a8f98', maxWidth: 505, fontFamily: FONT }}>
          Purpose-built for measuring how fast the world reacts. Designed for the AI era.
        </motion.p>
      </div>

      {!mobile && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.18 }} style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -20, paddingRight: 30 }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 12, fontSize: 15, letterSpacing: '-0.17px', color: '#8a8f98', textDecoration: 'none', fontFamily: FONT }}>
            <span style={{ fontWeight: 600, color: '#000' }}>New</span>
            Sentiment Velocity Engine v2 →
          </Link>
        </motion.div>
      )}

      <motion.div style={{ marginTop: mobile ? 32 : 60, y: mobile ? 0 : y, scale: mobile ? 1 : scale }} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}>
        <HeroProductMockup />
      </motion.div>
    </section>
  )
}

/* ─── Intro ─── */

function IntroSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '60px 20px 0' : '100px 76px 0' }}>
        <h2 style={{ fontSize: mobile ? 28 : 48, fontWeight: 600, lineHeight: mobile ? '34px' : '48px', letterSpacing: mobile ? '-0.5px' : '-1.06px', fontFamily: FONT, margin: 0 }}>
          A new kind of intelligence tool.
          <span style={{ color: '#8a8f98' }}>{' '}Purpose-built for organizations that need to understand public sentiment in real time, with AI workflows at its core.</span>
        </h2>
      </div>
    </Reveal>
  )
}

/* ─── Feature Cards ─── */

function FeatureCard({ label, title, description, showBorder, accentColor, mobile }: { label: string; title: string; description: string; showBorder: boolean; accentColor: string; mobile: boolean }) {
  return (
    <div style={{ flex: mobile ? 'none' : 1, width: mobile ? '100%' : undefined, borderRight: !mobile && showBorder ? '1px solid #E5E7EB' : 'none', paddingRight: !mobile && showBorder ? 32 : 0 }}>
      <div style={{ width: '100%', height: mobile ? 240 : 388, borderRadius: 12, background: `linear-gradient(135deg, ${accentColor}08 0%, #F8F8FA 50%, ${accentColor}05 100%)`, border: '1px solid #EBEBED', boxShadow: `0 2px 12px -2px ${accentColor}10, 0 1px 4px rgba(0,0,0,0.04)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 13, color: '#9CA3AF', fontFamily: MONO }}>[Illustration]</span>
      </div>
      <p style={{ fontSize: 11.8, lineHeight: '16.8px', color: '#8a8f98', fontFamily: MONO, textTransform: 'uppercase', opacity: 0.5, marginTop: 12, marginBottom: 0 }}>{label}</p>
      <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.17px', lineHeight: '24px', color: '#000', fontFamily: FONT, marginTop: 4 }}>{title}</h3>
      <p style={{ fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', fontFamily: FONT, margin: 0 }}>{description}</p>
    </div>
  )
}

function FeatureCards() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 40 : 32, padding: mobile ? '40px 20px 0' : '60px 76px 0' }}>
        <FeatureCard label="SIGNAL" title="Built for sentiment" description="SAUT is shaped by the needs of newsrooms, governments, and enterprises tracking public opinion." showBorder accentColor="#3B82F6" mobile={mobile} />
        <FeatureCard label="AGENTS" title="Powered by AI agents" description="Designed for workflows shared by humans and agents. From sourcing voices to generating reports." showBorder accentColor="#8B5CF6" mobile={mobile} />
        <FeatureCard label="VELOCITY" title="Designed for speed" description="Reduces noise and surfaces what matters to help teams act on sentiment shifts in real time." showBorder={false} accentColor="#EC4899" mobile={mobile} />
      </div>
    </Reveal>
  )
}

/* ─── Divider ─── */

function Divider() {
  const { mobile } = useScreen()
  return (
    <div style={{ padding: mobile ? '0 20px' : '0 46px' }}>
      <div style={{ height: 1, background: 'linear-gradient(90deg, transparent 0%, #E5E7EB 20%, #E5E7EB 80%, transparent 100%)', marginTop: mobile ? 48 : 80 }} />
    </div>
  )
}

/* ─── Sub-Feature ─── */

function SubFeature({ number, label, onClick }: { number: string; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', fontFamily: FONT, background: 'none', border: 'none', cursor: 'pointer', padding: '6px 8px', borderRadius: 6, transition: 'all 0.2s', minHeight: 44 }}
      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#F5F5F7'; (e.currentTarget.querySelector('.sf-label') as HTMLElement).style.color = '#000' }}
      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; (e.currentTarget.querySelector('.sf-label') as HTMLElement).style.color = '#8a8f98' }}
    >
      <span style={{ color: '#62666D', fontVariantNumeric: 'tabular-nums' }}>{number}</span>
      <span className="sf-label" style={{ color: '#8a8f98', transition: 'color 0.2s' }}>{label}</span>
    </button>
  )
}

/* ─── Numbered Section ─── */

function NumberedSection({ phase, phaseLabel, heading, description, subFeatures, productHeight = 620, onSpecOpen }: {
  phase: string; phaseLabel: string; heading: React.ReactNode; description: React.ReactNode
  subFeatures: { left: { n: string; l: string }[]; right: { n: string; l: string }[] }
  productHeight?: number; onSpecOpen: (id: string) => void
}) {
  const { mobile } = useScreen()
  const allFeatures = [...subFeatures.left, ...subFeatures.right]
  const hasFeatures = allFeatures.length > 0
  const px = mobile ? 20 : 46

  return (
    <Reveal>
      <div style={{ padding: `${mobile ? 48 : 90}px ${px}px 0`, position: 'relative' }}>
        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 16 : 40 }}>
          <div style={{ width: mobile ? '100%' : 500, paddingLeft: mobile ? 0 : 30, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: mobile ? 12 : 16 }}>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9CA3AF', fontFamily: MONO }}>{phase}</span>
              <span style={{ fontSize: 11, color: '#D1D5DB', fontFamily: MONO }}>—</span>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6B7280', fontFamily: MONO }}>{phaseLabel}</span>
            </div>
            <h2 style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: 0 }}>
              {heading}
            </h2>
          </div>
          <div style={{ flex: 1, paddingTop: mobile ? 0 : 36 }}>
            <p style={{ fontSize: mobile ? 18 : 24, letterSpacing: '-0.29px', lineHeight: mobile ? '26px' : '31.92px', color: '#000', fontFamily: FONT, margin: 0 }}>
              {description}
            </p>
          </div>
        </div>

        <div style={{ marginTop: mobile ? 32 : 70, height: mobile ? 320 : productHeight, borderRadius: 12, background: 'linear-gradient(180deg, #F8F8FA 0%, #F0F0F2 100%)', border: '1px solid #EBEBED', boxShadow: '0 4px 24px -4px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 13, color: '#9CA3AF', fontFamily: MONO }}>[Product visual]</span>
        </div>

        {hasFeatures && (
          <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 0 : 32, marginTop: mobile ? 20 : 36, justifyContent: mobile ? 'flex-start' : 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {subFeatures.left.map(f => <SubFeature key={f.n} number={f.n} label={f.l} onClick={() => onSpecOpen(f.n)} />)}
            </div>
            {subFeatures.right.length > 0 && (
              <>
                {!mobile && <div style={{ width: 1, backgroundColor: '#E5E7EB', alignSelf: 'stretch' }} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {subFeatures.right.map(f => <SubFeature key={f.n} number={f.n} label={f.l} onClick={() => onSpecOpen(f.n)} />)}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Reveal>
  )
}

/* ─── The Signal ─── */

function SignalEntry({ tag, title, summary, date, isNew, mobile }: { tag: string; title: string; summary: string; date: string; isNew?: boolean; mobile?: boolean }) {
  return (
    <div style={{ flex: mobile ? 'none' : 1, width: mobile ? '100%' : undefined, display: 'flex', flexDirection: 'column', paddingBottom: mobile ? 24 : 0, borderBottom: mobile ? '1px solid #F0F0F0' : 'none', marginBottom: mobile ? 24 : 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: MONO, color: isNew ? '#fff' : '#6B7280', backgroundColor: isNew ? '#111' : '#F5F5F7', padding: '3px 8px', borderRadius: 4 }}>{tag}</span>
      </div>
      <h4 style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.17px', lineHeight: '24px', color: '#000', fontFamily: FONT, margin: 0 }}>{title}</h4>
      <p style={{ fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', fontFamily: FONT, margin: '8px 0 0', maxWidth: mobile ? undefined : 280 }}>{summary}</p>
      <p style={{ fontSize: 11.8, lineHeight: '16.8px', color: '#9CA3AF', fontFamily: MONO, textTransform: 'uppercase', marginTop: 20 }}>{date}</p>
    </div>
  )
}

function SignalSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '48px 20px 0' : '90px 76px 0' }}>
        <div style={{ display: 'flex', alignItems: mobile ? 'flex-start' : 'baseline', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 4 : 12 }}>
          <h2 style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: 0 }}>The Signal</h2>
          <span style={{ fontSize: 14, color: '#9CA3AF', fontFamily: FONT }}>Latest dispatches</span>
        </div>
        <div style={{ marginTop: mobile ? 32 : 60, borderTop: '1px solid #E5E7EB', paddingTop: mobile ? 24 : 32 }}>
          <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: 0 }}>
            <SignalEntry tag="New" title="AI-powered voice extraction" summary="Automatically surface the most relevant voices from social conversations for every poll." date="Feb 26, 2026" isNew mobile={mobile} />
            <SignalEntry tag="Analytics" title="Regional sentiment breakdowns" summary="View sentiment data sliced by geographic region with real-time map visualizations." date="Feb 12, 2026" mobile={mobile} />
            {!mobile && <>
              <SignalEntry tag="Integrations" title="SAUT MCP for developer tools" summary="Connect SAUT to your existing tools with the Model Context Protocol server." date="Feb 4, 2026" mobile={mobile} />
              <SignalEntry tag="Core" title="Response velocity tracking" summary="Measure how fast public opinion shifts with real-time velocity metrics on every poll." date="Jan 28, 2026" mobile={mobile} />
            </>}
          </div>
        </div>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: mobile ? 8 : 40, fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', textDecoration: 'none', fontFamily: FONT }}>
          All dispatches <span style={{ color: '#62666D' }}>→</span>
        </Link>
      </div>
    </Reveal>
  )
}

/* ─── Voices ─── */

function VoiceCard({ quote, name, role, sector, mobile }: { quote: string; name: string; role: string; sector: string; mobile?: boolean }) {
  return (
    <div style={{ flex: mobile ? 'none' : 1, width: mobile ? '100%' : undefined, borderRadius: 12, backgroundColor: '#fff', padding: mobile ? '20px 24px' : '28px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: mobile ? 280 : 420, border: '1px solid #EBEBED' }}>
      <div>
        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: MONO, color: '#9CA3AF', backgroundColor: '#F5F5F7', padding: '3px 8px', borderRadius: 4 }}>{sector}</span>
        <p style={{ fontSize: mobile ? 20 : 24, fontWeight: 400, letterSpacing: '-0.5px', lineHeight: mobile ? '28px' : '32px', color: '#111', fontFamily: FONT, margin: '16px 0 0' }}>"{quote}"</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 20, borderTop: '1px solid #F0F0F0', marginTop: 20 }}>
        <div style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F2' }} />
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#111', fontFamily: FONT, margin: 0 }}>{name}</p>
          <p style={{ fontSize: 13, color: '#9CA3AF', fontFamily: FONT, margin: 0 }}>{role}</p>
        </div>
      </div>
    </div>
  )
}

function StatCard({ value, label, mobile }: { value: string; label: string; mobile?: boolean }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', padding: mobile ? '20px 8px' : '32px 16px' }}>
      <p style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, letterSpacing: '-1px', lineHeight: 1, color: '#111', fontFamily: FONT, margin: 0 }}>{value}</p>
      <p style={{ fontSize: mobile ? 11 : 13, color: '#9CA3AF', fontFamily: FONT, margin: '8px 0 0' }}>{label}</p>
    </div>
  )
}

function VoicesSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '48px 20px 0' : '90px 46px 0' }}>
        <div style={{ paddingLeft: mobile ? 0 : 32, paddingRight: mobile ? 0 : 32 }}>
          <h2 style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: '0 0 8px' }}>Voices</h2>
          <p style={{ fontSize: mobile ? 14 : 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', fontFamily: FONT, margin: 0 }}>
            From newsrooms to government agencies — organizations trust SAUT to understand what the world thinks.
          </p>
        </div>

        {mobile ? (
          <div style={{ marginTop: 32, borderTop: '1px solid #E5E7EB', borderBottom: '1px solid #E5E7EB' }}>
            <div style={{ display: 'flex' }}>
              <StatCard value="12M+" label="Sentiment signals processed" mobile />
              <StatCard value="< 2s" label="Average poll generation time" mobile />
            </div>
            <div style={{ height: 1, backgroundColor: '#E5E7EB' }} />
            <div style={{ display: 'flex' }}>
              <StatCard value="140+" label="Countries with active coverage" mobile />
              <StatCard value="99.9%" label="Platform uptime" mobile />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', marginTop: 48, borderTop: '1px solid #E5E7EB', borderBottom: '1px solid #E5E7EB' }}>
            <StatCard value="12M+" label="Sentiment signals processed" />
            <div style={{ width: 1, backgroundColor: '#E5E7EB', alignSelf: 'stretch' }} />
            <StatCard value="< 2s" label="Average poll generation time" />
            <div style={{ width: 1, backgroundColor: '#E5E7EB', alignSelf: 'stretch' }} />
            <StatCard value="140+" label="Countries with active coverage" />
            <div style={{ width: 1, backgroundColor: '#E5E7EB', alignSelf: 'stretch' }} />
            <StatCard value="99.9%" label="Platform uptime" />
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: 12, marginTop: mobile ? 24 : 40 }}>
          <VoiceCard sector="Government" quote="SAUT gives us a pulse on public opinion that used to take weeks of polling. Now it's real-time." name="[Name]" role="[Government Agency]" mobile={mobile} />
          <VoiceCard sector="Media" quote="The speed at which we can track sentiment shifts has completely changed how we cover breaking news." name="[Name]" role="[Media Organization]" mobile={mobile} />
          {!mobile && <VoiceCard sector="Enterprise" quote="We replaced three different tools with SAUT. The AI agent handles what took our team an entire day." name="[Name]" role="[Enterprise Organization]" />}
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
        <h2 style={{ fontSize: mobile ? 40 : 72, fontWeight: 600, lineHeight: mobile ? '44px' : '72px', letterSpacing: mobile ? '-0.8px' : '-1.58px', fontFamily: FONT, margin: '0 auto' }}>
          Built for the future.
          <br />
          Available today.
        </h2>
        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', justifyContent: 'center', gap: 12, marginTop: mobile ? 24 : 32 }}>
          <Link href="/signup" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: mobile ? 48 : 40, padding: '0 20px', borderRadius: 6, backgroundColor: '#000', fontSize: 15, fontWeight: 600, color: '#fff', textDecoration: 'none', fontFamily: FONT }}>Get started</Link>
          <Link href="/enterprise/contact" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: mobile ? 48 : 40, padding: '0 20px', borderRadius: 6, backgroundColor: '#fff', border: '1px solid #E5E7EB', fontSize: 15, fontWeight: 600, color: '#000', textDecoration: 'none', fontFamily: FONT, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>Contact sales</Link>
        </div>
      </div>
    </Reveal>
  )
}

/* ─── Page ─── */

export function EnterpriseClient() {
  const [activeSpec, setActiveSpec] = useState<string | null>(null)
  const { mobile } = useScreen()
  const openSpec = useCallback((id: string) => setActiveSpec(id), [])
  const closeSpec = useCallback(() => setActiveSpec(null), [])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) { if (e.key === 'Escape') setActiveSpec(null) }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fff', color: '#000', overflowX: 'hidden' }}>
      <Nav />
      <TechSpecsSidebar spec={activeSpec ? TECH_SPECS[activeSpec] ?? null : null} onClose={closeSpec} mobile={mobile} />

      <main style={{ maxWidth: 1440, margin: '0 auto', width: '100%' }}>
        <Hero />
        <IntroSection />
        <FeatureCards />

        <Divider />
        <NumberedSection phase="01" phaseLabel="Intake" heading={<>Make sentiment<br />operations self-driving</>} description="Turn social conversations and public discourse into actionable sentiment polls that are sourced, scored, and published for the right audience." subFeatures={{ left: [{ n: '1.1', l: 'SAUT Agent' }, { n: '1.3', l: 'Source Requests' }], right: [{ n: '1.2', l: 'Triage' }, { n: '1.4', l: 'SAUT Asks' }] }} onSpecOpen={openSpec} />

        <Divider />
        <NumberedSection phase="02" phaseLabel="Plan" heading={<>Define the<br />coverage direction</>} description="Plan and coordinate sentiment campaigns from idea to launch. Align your team with initiatives, topic roadmaps, and clear editorial briefs." subFeatures={{ left: [{ n: '2.1', l: 'Projects' }, { n: '2.3', l: 'Initiatives' }], right: [{ n: '2.2', l: 'Documents' }, { n: '2.4', l: 'Visual Planning' }] }} onSpecOpen={openSpec} />

        <Divider />
        <NumberedSection phase="03" phaseLabel="Build" heading={<>Move work forward<br />across teams and agents</>} description="Deploy AI agents that work alongside your team. Handle complex sentiment pipelines together or delegate entire poll operations end-to-end." subFeatures={{ left: [{ n: '3.1', l: 'Issues' }, { n: '3.3', l: 'SAUT MCP' }, { n: '3.5', l: 'Cycles' }], right: [{ n: '3.2', l: 'Agents' }, { n: '3.4', l: 'Pipeline Automations' }] }} onSpecOpen={openSpec} />

        <Divider />
        <NumberedSection phase="04" phaseLabel="Review" heading={<>Review outputs<br />and agent work</>} description="Understand poll quality at a glance with structured diffs for human and agent output. Review, discuss, and approve — all within SAUT." subFeatures={{ left: [], right: [] }} productHeight={580} onSpecOpen={openSpec} />

        <Divider />
        <NumberedSection phase="05" phaseLabel="Monitor" heading={<>Understand<br />sentiment at scale</>} description="Take the guesswork out of public opinion tracking with live dashboards, sentiment analytics, and alerts that surface what needs your attention." subFeatures={{ left: [{ n: '5.1', l: 'Pulse' }, { n: '5.3', l: 'Dashboards' }], right: [{ n: '5.2', l: 'Insights' }] }} onSpecOpen={openSpec} />

        <Divider />
        <SignalSection />
        <VoicesSection />
        <CTASection />
      </main>
    </div>
  )
}
