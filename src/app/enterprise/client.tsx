'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useInView } from 'framer-motion'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

const ease = [0.4, 0, 0.2, 1] as const
const smooth = [0.16, 1, 0.3, 1] as const
const M = 'font-[family-name:var(--font-geist-mono)]'

function useCounter(target: number, dur = 2) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView) return
    let t = 0
    const step = target / (dur * 60)
    const id = setInterval(() => { t += step; if (t >= target) { setV(target); clearInterval(id) } else setV(Math.floor(t)) }, 1000 / 60)
    return () => clearInterval(id)
  }, [inView, target, dur])
  return { ref, v }
}

function Ct({ target, dur, suffix = '', className = '' }: { target: number; dur?: number; suffix?: string; className?: string }) {
  const { ref, v } = useCounter(target, dur)
  return <span ref={ref} className={className}>{v.toLocaleString()}{suffix}</span>
}

/* ═══════════════════════════════════════════════════════════
   NAV
   ═══════════════════════════════════════════════════════════ */

function Nav() {
  const [s, setS] = useState(false)
  useEffect(() => {
    const h = () => setS(window.scrollY > 10)
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])

  return (
    <motion.header
      className="fixed top-0 inset-x-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: s ? 'rgba(255,255,255,0.82)' : 'transparent',
        backdropFilter: s ? 'blur(20px) saturate(180%)' : 'none',
        WebkitBackdropFilter: s ? 'blur(20px) saturate(180%)' : 'none',
        borderBottom: s ? '1px solid rgba(0,0,0,0.06)' : '1px solid transparent',
      }}
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease }}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6 lg:px-10">
        <Link href="/"><Logo variant="full" /></Link>
        <nav className="hidden md:flex items-center gap-8">
          {([['Product', '/'], ['Enterprise', '/enterprise'], ['About', '/about']] as const).map(([l, h]) => (
            <Link key={l} href={h} className="text-[14px] text-muted hover:text-text transition-colors duration-200">{l}</Link>
          ))}
        </nav>
        <a href="#cta" className="rounded-lg bg-text text-bg px-5 py-2 text-[14px] font-semibold hover:scale-[1.03] hover:shadow-lg transition-all duration-200">Get Started</a>
      </div>
    </motion.header>
  )
}

/* ═══════════════════════════════════════════════════════════
   APP FRAME — wraps every dashboard visual
   ═══════════════════════════════════════════════════════════ */

function AppFrame({ activeTab = 'Overview', children }: { activeTab?: string; children: ReactNode }) {
  const tabs = ['Overview', 'Signals', 'Velocity', 'Alerts', 'Settings']
  return (
    <div className="rounded-2xl border border-border overflow-hidden" style={{ boxShadow: '0 4px 40px rgba(0,0,0,0.06)' }}>
      <div className="flex items-center justify-between px-5 py-3 bg-bg border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-text" />
          <span className={`${M} text-[11px] font-semibold text-text`}>SAUT Enterprise</span>
        </div>
        <div className="flex gap-5">
          {tabs.map(t => (
            <span key={t} className={`${M} text-[11px] ${t === activeTab ? 'text-text font-medium border-b-2 border-text pb-0.5' : 'text-text-tertiary'}`}>{t}</span>
          ))}
        </div>
      </div>
      <div className="bg-card">{children}</div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   HERO
   ═══════════════════════════════════════════════════════════ */

const WORDS = ['newsrooms', 'enterprises', 'governments', 'markets']

function Hero() {
  const [wi, setWi] = useState(0)
  useEffect(() => { const id = setInterval(() => setWi(i => (i + 1) % WORDS.length), 2800); return () => clearInterval(id) }, [])

  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const frameY = useTransform(scrollYProgress, [0, 1], [0, -80])
  const frameScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.96])

  return (
    <section ref={ref} className="relative pt-[200px] pb-[120px] lg:pt-[240px] lg:pb-[160px] overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <motion.div className="text-center max-w-[900px] mx-auto" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }}>
          <h1 className="text-[clamp(3rem,7vw,80px)] font-medium tracking-[-0.03em] leading-[1.1] text-text">
            The sentiment intelligence<br />platform for{' '}
            <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.12em', verticalAlign: 'baseline' }}>
              <AnimatePresence mode="wait">
                <motion.span key={WORDS[wi]} className="absolute left-0 whitespace-nowrap text-text-tertiary"
                  initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -40, filter: 'blur(8px)' }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}>{WORDS[wi]}</motion.span>
              </AnimatePresence>
            </span>
          </h1>
          <motion.p className="mt-6 text-[18px] leading-[1.6] text-muted max-w-[600px] mx-auto" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.15 }}>
            Purpose-built for measuring how fast the world reacts. Designed for teams that need to know before it becomes a headline.
          </motion.p>
          <motion.div className="mt-10 flex flex-wrap gap-4 justify-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.25 }}>
            <a href="#cta" className="rounded-[10px] bg-text text-bg px-8 py-[14px] text-[15px] font-semibold hover:scale-[1.04] hover:shadow-xl transition-all duration-200">Request Access</a>
            <Link href="/" className="rounded-[10px] border border-border text-muted px-8 py-[14px] text-[15px] font-semibold hover:border-separator hover:text-text transition-all duration-200">Explore Live Polls</Link>
          </motion.div>
        </motion.div>

        <motion.div className="mt-16 lg:mt-20" style={{ y: frameY, scale: frameScale }} initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: smooth, delay: 0.35 }}>
          <HeroDashboard />
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   HERO DASHBOARD — realistic overview screen
   ═══════════════════════════════════════════════════════════ */

function HeroDashboard() {
  return (
    <AppFrame activeTab="Overview">
      <div className="p-6 lg:p-8 space-y-6">
        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Velocity', value: <Ct target={4} suffix=".2×" className="tabular-nums" />, sub: 'above baseline' },
            { label: 'Signals Classified', value: <Ct target={12847} className="tabular-nums" />, sub: 'last 24 hours' },
            { label: 'Active Anomalies', value: '3', sub: 'requires attention' },
          ].map((s, i) => (
            <motion.div key={s.label} className="rounded-xl border border-border bg-bg p-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.6 + i * 0.12, ease }}>
              <p className={`${M} text-[10px] text-text-tertiary tracking-wider uppercase`}>{s.label}</p>
              <p className="text-[22px] font-semibold text-text mt-1">{s.value}</p>
              <p className="text-[11px] text-text-tertiary mt-0.5">{s.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Chart area */}
        <div className="rounded-xl border border-border bg-bg p-5">
          <div className="flex items-center justify-between mb-4">
            <span className={`${M} text-[11px] text-text-tertiary tracking-wider`}>SENTIMENT VELOCITY — TOP EVENTS (24H)</span>
            <div className="flex gap-5">
              {[['var(--color-support)', 'Supportive'], ['var(--color-oppose)', 'Critical'], ['var(--color-text-tertiary)', 'Neutral']].map(([c, l]) => (
                <span key={l} className="flex items-center gap-1.5 text-[10px] text-text-tertiary">
                  <span className="w-3 h-[2px] rounded-full" style={{ background: c }} />{l}
                </span>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 600 160" className="w-full" fill="none">
            {[0, 40, 80, 120, 160].map(y => <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
            {['0h', '6h', '12h', '18h', '24h'].map((l, i) => <text key={l} x={i * 150} y="158" fill="var(--color-text-tertiary)" fontSize="9" fontFamily="var(--font-geist-mono)">{l}</text>)}
            <motion.path d="M0 120 C50 110,100 40,180 60 S300 20,400 35 S520 15,600 28" stroke="var(--color-support)" strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'easeOut', delay: 0.8 }} />
            <motion.path d="M0 80 C80 88,160 105,240 95 S360 115,440 108 S540 120,600 105" stroke="var(--color-oppose)" strokeWidth="1.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'easeOut', delay: 1.1 }} />
            <motion.path d="M0 100 C60 96,140 104,220 98 S340 102,420 96 S520 100,600 92" stroke="var(--color-text-tertiary)" strokeWidth="1" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'easeOut', delay: 1.4 }} />
          </svg>
        </div>

        {/* Recent signals table */}
        <div className="rounded-xl border border-border bg-bg overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <span className={`${M} text-[11px] text-text-tertiary tracking-wider`}>RECENT SIGNALS</span>
          </div>
          {[
            { topic: 'EU Trade Policy', stance: 'Critical', stanceColor: 'text-oppose', vel: '4.2×', src: 'Reddit', time: '2m ago' },
            { topic: 'Tech Earnings Cycle', stance: 'Supportive', stanceColor: 'text-support', vel: '1.8×', src: 'X', time: '8m ago' },
            { topic: 'Climate Summit Response', stance: 'Divided', stanceColor: 'text-pro', vel: '3.1×', src: 'News', time: '14m ago' },
          ].map((r, i) => (
            <motion.div key={r.topic} className="flex items-center gap-4 px-4 py-3 border-b border-border last:border-b-0 hover:bg-card-hover transition-colors" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 1.8 + i * 0.12, ease }}>
              <span className={`w-[6px] h-[6px] rounded-full shrink-0 ${r.stanceColor === 'text-oppose' ? 'bg-oppose' : r.stanceColor === 'text-support' ? 'bg-support' : 'bg-pro'}`} />
              <span className="text-[13px] font-medium text-text flex-1">{r.topic}</span>
              <span className={`${M} text-[11px] ${r.stanceColor} w-20`}>{r.stance}</span>
              <span className={`${M} text-[11px] text-text tabular-nums w-12`}>{r.vel}</span>
              <span className={`${M} text-[11px] text-text-tertiary w-14`}>{r.src}</span>
              <span className={`${M} text-[10px] text-text-tertiary w-14 text-right`}>{r.time}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </AppFrame>
  )
}

/* ═══════════════════════════════════════════════════════════
   FEATURE INTRO — two-tone headline + 3 FIG cards
   ═══════════════════════════════════════════════════════════ */

function FeatureIntro() {
  const cards = [
    { label: 'VELOCITY ENGINE', title: 'Velocity over volume', desc: 'We measure how fast things are changing, not how big the pile is. Speed of shift is the signal that matters.', svg: <IllVelocity /> },
    { label: 'SIGNAL ARCHITECTURE', title: 'Signal over noise', desc: 'Every feature makes the signal clearer, not louder. Stance classification, not keyword counting.', svg: <IllSignal /> },
    { label: 'NEUTRAL INFRASTRUCTURE', title: 'Neutral by design', desc: 'Infrastructure, not editorial. Every position represented fairly. The platform has no opinion.', svg: <IllNeutral /> },
  ]

  return (
    <section className="py-[120px] lg:py-[160px]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <motion.h2 className="text-[clamp(2rem,5vw,64px)] font-medium tracking-[-0.02em] leading-[1.15] max-w-[1000px]" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} viewport={{ once: true }}>
          <span className="text-text">A new category of intelligence.</span>{' '}
          <span className="text-text-tertiary">Purpose-built for measuring public reaction velocity, with real-time classification at its core.</span>
        </motion.h2>
        <div className="grid md:grid-cols-3 gap-5 mt-20">
          {cards.map((c, i) => (
            <motion.div key={c.label} className="rounded-[24px] border border-border bg-card p-10 lg:p-12 flex flex-col cursor-pointer group" style={{ minHeight: 450 }}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4, boxShadow: '0 20px 60px rgba(0,0,0,0.06)', borderColor: 'var(--color-separator)' }}
              transition={{ duration: 0.5, delay: i * 0.1, ease }} viewport={{ once: true }}>
              <span className={`${M} text-[11px] font-semibold tracking-[0.08em] text-text-tertiary`}>{c.label}</span>
              <div className="my-8 flex-1 flex items-center justify-center text-text-tertiary/30 group-hover:text-text-tertiary/50 transition-colors duration-500">{c.svg}</div>
              <h3 className="text-[18px] font-semibold text-text leading-[1.4] mb-3">{c.title}</h3>
              <p className="text-[15px] text-muted leading-[1.65]">{c.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function IllVelocity() {
  return (
    <svg width="180" height="140" viewBox="0 0 180 140" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
      <motion.path d="M10 110 C40 100,60 35,90 55 S130 15,170 30" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2, ease: 'easeOut' }} viewport={{ once: true }} />
      <motion.path d="M10 85 C50 90,80 110,120 95 S150 105,170 90" opacity="0.4" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2, ease: 'easeOut', delay: 0.3 }} viewport={{ once: true }} />
      <motion.circle cx="90" cy="55" r="4" fill="currentColor" stroke="none" initial={{ scale: 0 }} whileInView={{ scale: 1 }} transition={{ delay: 1.5, duration: 0.3 }} viewport={{ once: true }} />
      <line x1="90" y1="55" x2="90" y2="130" strokeDasharray="3 6" opacity="0.2" />
      <line x1="10" y1="130" x2="170" y2="130" opacity="0.15" />
    </svg>
  )
}
function IllSignal() {
  return (
    <svg width="180" height="140" viewBox="0 0 180 140" fill="none" stroke="currentColor" strokeWidth="1.2">
      {[20, 50, 80, 110, 140].map((x, i) => {
        const h = [50, 75, 110, 65, 45]
        return <motion.rect key={x} x={x} y={130 - h[i]!} width="16" height={h[i]} rx="4" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} transition={{ duration: 0.6, delay: i * 0.1, ease: smooth }} viewport={{ once: true }} style={{ transformOrigin: 'bottom' }} />
      })}
      <line x1="10" y1="38" x2="170" y2="38" strokeDasharray="4 8" opacity="0.2" />
      <line x1="10" y1="130" x2="170" y2="130" opacity="0.15" />
    </svg>
  )
}
function IllNeutral() {
  return (
    <svg width="180" height="140" viewBox="0 0 180 140" fill="none" stroke="currentColor" strokeWidth="1.2">
      <motion.circle cx="90" cy="70" r="50" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 1.5, ease: 'easeOut' }} viewport={{ once: true }} />
      <motion.circle cx="90" cy="70" r="32" opacity="0.5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 1.5, ease: 'easeOut', delay: 0.2 }} viewport={{ once: true }} />
      <motion.circle cx="90" cy="70" r="14" opacity="0.3" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 1.5, ease: 'easeOut', delay: 0.4 }} viewport={{ once: true }} />
      <line x1="90" y1="12" x2="90" y2="128" strokeDasharray="3 6" opacity="0.15" />
      <line x1="32" y1="70" x2="148" y2="70" strokeDasharray="3 6" opacity="0.15" />
    </svg>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION PRIMITIVES — pill, expandable, section wrapper
   ═══════════════════════════════════════════════════════════ */

function SectionPill({ number, label }: { number: string; label: string }) {
  return (
    <div className={`inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 ${M} text-[12px]`}>
      <span className="font-semibold text-text">{number}</span>
      <span className="text-muted">{label}</span>
      <span className="text-separator">→</span>
    </div>
  )
}

function Expandable({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-[18px] text-left cursor-pointer group">
        <span className={`${M} text-[14px] ${open ? 'text-text' : 'text-muted'} group-hover:text-text transition-colors duration-200`}>{label}</span>
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }} className="text-text-tertiary text-lg font-light select-none">+</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ height: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }, opacity: { duration: 0.25 } }} className="overflow-hidden">
            <div className="pb-5 text-[14px] text-text-secondary leading-[1.7] max-w-2xl">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ pill, headline, desc, visual, expandables }: {
  pill: [string, string]
  headline: string
  desc: string
  visual?: ReactNode
  expandables: { label: string; text: string }[]
}) {
  return (
    <section className="py-[120px] lg:py-[160px]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        {/* Headline */}
        <motion.h2 className="text-[clamp(1.75rem,4vw,52px)] font-medium tracking-[-0.02em] leading-[1.15] text-text max-w-[800px]"
          initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} viewport={{ once: true }}>
          {headline}
        </motion.h2>

        {/* Description */}
        <motion.p className="mt-5 text-[16px] leading-[1.65] text-muted max-w-2xl"
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.08 }} viewport={{ once: true }}>
          {desc}
        </motion.p>

        {/* Pill */}
        <motion.div className="mt-8" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.14 }} viewport={{ once: true }}>
          <SectionPill number={pill[0]} label={pill[1]} />
        </motion.div>

        {/* GIANT visual — full width */}
        {visual && (
          <motion.div className="mt-12 lg:mt-16"
            initial={{ opacity: 0, y: 60, scale: 0.98 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, ease: smooth, delay: 0.18 }} viewport={{ once: true }}>
            {visual}
          </motion.div>
        )}

        {/* Expandable sub-features */}
        <motion.div className="mt-14 border-t border-border"
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.25 }} viewport={{ once: true }}>
          {expandables.map(e => <Expandable key={e.label} label={e.label}>{e.text}</Expandable>)}
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION 1.0 — INGEST DASHBOARD
   Realistic ingestion screen with platform cards + signal table
   ═══════════════════════════════════════════════════════════ */

function IngestScreen() {
  const platforms = [
    { name: 'Reddit', rate: '3,421', pct: 82, letter: 'R', color: '#FF4500' },
    { name: 'X (Twitter)', rate: '8,102', pct: 68, letter: 'X', color: '#0a0a0a' },
    { name: 'News Wires', rate: '1,847', pct: 91, letter: 'N', color: '#2563eb' },
    { name: 'Forums', rate: '892', pct: 54, letter: 'F', color: '#7c3aed' },
  ]
  const signals = [
    { topic: 'EU Trade Policy', stance: 'Critical', sc: 'bg-oppose', src: 'Reddit', time: '2m' },
    { topic: 'Tech Layoffs Wave', stance: 'Supportive', sc: 'bg-support', src: 'X', time: '4m' },
    { topic: 'Central Bank Statement', stance: 'Divided', sc: 'bg-pro', src: 'News', time: '6m' },
    { topic: 'Climate Summit Outcome', stance: 'Supportive', sc: 'bg-support', src: 'Forums', time: '8m' },
  ]

  return (
    <AppFrame activeTab="Signals">
      <div className="p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[16px] font-semibold text-text">Ingestion Status</h3>
          <div className="flex items-center gap-2">
            <motion.div className="w-2 h-2 rounded-full bg-support" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
            <span className={`${M} text-[11px] text-support font-medium`}>Live</span>
          </div>
        </div>

        {/* Platform cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {platforms.map((p, i) => (
            <motion.div key={p.name} className="rounded-xl border border-border bg-bg p-4"
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.08, ease }} viewport={{ once: true }}>
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold text-white" style={{ background: p.color }}>{p.letter}</div>
                <span className="text-[13px] font-medium text-text">{p.name}</span>
              </div>
              <p className={`${M} text-[11px] text-text-tertiary mb-2`}>{p.rate}/hr</p>
              <div className="w-full h-[5px] bg-border rounded-full overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ background: p.color }}
                  initial={{ width: '0%' }} whileInView={{ width: `${p.pct}%` }} transition={{ duration: 1.5, delay: 0.3 + i * 0.1, ease: 'easeOut' }} viewport={{ once: true }} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Signals table */}
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="grid grid-cols-[auto_1fr_100px_70px_50px] gap-x-4 items-center px-4 py-2.5 bg-bg border-b border-border">
            <span className={`${M} text-[10px] text-text-tertiary`} />
            <span className={`${M} text-[10px] text-text-tertiary tracking-wider`}>TOPIC</span>
            <span className={`${M} text-[10px] text-text-tertiary tracking-wider`}>STANCE</span>
            <span className={`${M} text-[10px] text-text-tertiary tracking-wider`}>SOURCE</span>
            <span className={`${M} text-[10px] text-text-tertiary tracking-wider text-right`}>AGE</span>
          </div>
          {signals.map((s, i) => (
            <motion.div key={s.topic}
              className="grid grid-cols-[auto_1fr_100px_70px_50px] gap-x-4 items-center px-4 py-3 border-b border-border last:border-b-0 hover:bg-card-hover transition-colors cursor-pointer"
              initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: i * 0.08, ease }} viewport={{ once: true }}>
              <span className={`w-[6px] h-[6px] rounded-full ${s.sc}`} />
              <span className="text-[13px] font-medium text-text truncate">{s.topic}</span>
              <span className={`${M} text-[11px] ${s.sc === 'bg-oppose' ? 'text-oppose' : s.sc === 'bg-support' ? 'text-support' : 'text-pro'}`}>{s.stance}</span>
              <span className={`${M} text-[11px] text-text-tertiary`}>{s.src}</span>
              <span className={`${M} text-[10px] text-text-tertiary text-right`}>{s.time}</span>
            </motion.div>
          ))}
        </div>

        {/* Bottom stats */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          <span className={`${M} text-[11px] text-text-tertiary`}><Ct target={12847} className="font-semibold text-text" /> signals classified</span>
          <span className={`${M} text-[11px] text-text-tertiary`}><span className="font-semibold text-text">14</span> platforms active</span>
        </div>
      </div>
    </AppFrame>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION 2.0 — VELOCITY DASHBOARD
   Realistic chart screen with curves, stats, pattern insight
   ═══════════════════════════════════════════════════════════ */

function VelocityScreen() {
  return (
    <AppFrame activeTab="Velocity">
      <div className="p-6 lg:p-8">
        {/* Topic header */}
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[16px] font-semibold text-text">ECB Rate Decision</h3>
          <div className="flex items-center gap-2">
            <span className={`${M} text-[11px] text-text-tertiary`}>Live</span>
            <motion.div className="w-2 h-2 rounded-full bg-support" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
          </div>
        </div>
        <p className={`${M} text-[11px] text-text-tertiary mb-6`}>Sentiment Velocity — Last 24 Hours</p>

        {/* Chart */}
        <div className="rounded-xl border border-border bg-bg p-5 mb-6">
          <div className="flex justify-end gap-5 mb-4">
            {[['var(--color-support)', 'Supportive'], ['var(--color-oppose)', 'Critical'], ['var(--color-text-tertiary)', 'Neutral']].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1.5 text-[10px] text-text-tertiary">
                <span className="w-3 h-[2px] rounded-full" style={{ background: c }} />{l}
              </span>
            ))}
          </div>
          <svg viewBox="0 0 600 180" className="w-full" fill="none">
            {[0, 45, 90, 135, 180].map(y => <line key={y} x1="40" y1={y} x2="600" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
            {['High', '', 'Med', '', 'Low'].map((l, i) => l && <text key={i} x="0" y={i * 45 + 4} fill="var(--color-text-tertiary)" fontSize="9" fontFamily="var(--font-geist-mono)">{l}</text>)}
            {['0h', '4h', '8h', '12h', '16h', '20h', '24h'].map((l, i) => <text key={l} x={40 + i * 80} y="178" fill="var(--color-text-tertiary)" fontSize="9" fontFamily="var(--font-geist-mono)">{l}</text>)}
            <motion.path d="M40 140 C80 130,120 50,200 70 S320 25,420 42 S540 18,600 30" stroke="var(--color-support)" strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut' }} viewport={{ once: true }} />
            <motion.path d="M40 90 C100 98,180 115,260 105 S380 125,460 115 S560 130,600 112" stroke="var(--color-oppose)" strokeWidth="1.5" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 0.3 }} viewport={{ once: true }} />
            <motion.path d="M40 112 C80 108,160 116,240 110 S360 114,440 108 S540 112,600 104" stroke="var(--color-text-tertiary)" strokeWidth="1" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 0.6 }} viewport={{ once: true }} />
            <motion.circle cx="420" cy="42" r="4" fill="var(--color-support)" initial={{ scale: 0 }} whileInView={{ scale: 1 }} transition={{ delay: 2, duration: 0.3 }} viewport={{ once: true }} />
            <motion.line x1="420" y1="42" x2="420" y2="165" stroke="var(--color-border)" strokeWidth="1" strokeDasharray="3 4" initial={{ opacity: 0 }} whileInView={{ opacity: 0.6 }} transition={{ delay: 2.2 }} viewport={{ once: true }} />
          </svg>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Velocity', value: '4.2×', sub: 'above baseline' },
            { label: 'Direction', value: '↑ Accelerating', sub: 'last 2 hours' },
            { label: 'Anomaly Score', value: 'HIGH', sub: 'vs historical', highlight: true },
          ].map((s, i) => (
            <motion.div key={s.label} className="rounded-xl border border-border bg-bg p-4"
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.08, ease }} viewport={{ once: true }}>
              <p className={`${M} text-[10px] text-text-tertiary tracking-wider uppercase mb-1`}>{s.label}</p>
              <p className={`text-[18px] font-semibold ${s.highlight ? 'text-oppose' : 'text-text'}`}>{s.value}</p>
              <p className="text-[11px] text-text-tertiary mt-0.5">{s.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Pattern insight */}
        <motion.div className="rounded-xl border border-border bg-bg px-5 py-3.5 flex items-center gap-3"
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ delay: 0.5 }} viewport={{ once: true }}>
          <span className="w-5 h-5 rounded-full bg-oppose/10 flex items-center justify-center text-oppose text-[10px]">!</span>
          <span className={`${M} text-[12px] text-text`}>Pattern: Matches pre-backlash archetype <span className="text-oppose font-semibold">(87% confidence)</span></span>
        </motion.div>
      </div>
    </AppFrame>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION 3.0 — ALERTS DASHBOARD
   Realistic anomaly list with severity, confidence, geo tags
   ═══════════════════════════════════════════════════════════ */

function AlertsScreen() {
  const alerts = [
    { topic: 'EU Trade Policy', type: 'Velocity Spike — 4.2× baseline', conf: 94, geo: 'EU, US', sev: 'HIGH', sevColor: 'text-oppose bg-oppose/10', time: '2m ago' },
    { topic: 'Tech Earnings Cycle', type: 'Polarization Shift — widening', conf: 87, geo: 'US, APAC', sev: 'MED', sevColor: 'text-pro bg-pro/10', time: '8m ago' },
    { topic: 'Central Bank Statement', type: 'Pattern Match — pre-backlash', conf: 91, geo: 'Global', sev: 'HIGH', sevColor: 'text-oppose bg-oppose/10', time: '14m ago' },
    { topic: 'Climate Summit Talks', type: 'Acceleration Anomaly — 3.1×', conf: 78, geo: 'EU, LATAM', sev: 'LOW', sevColor: 'text-text-tertiary bg-badge', time: '22m ago' },
  ]

  return (
    <AppFrame activeTab="Alerts">
      <div className="p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[16px] font-semibold text-text">Active Anomalies</h3>
          <span className={`${M} text-[11px] font-medium text-oppose bg-oppose/10 px-2.5 py-1 rounded-full`}>4 active</span>
        </div>

        {/* Alert list */}
        <div className="rounded-xl border border-border overflow-hidden mb-6">
          {alerts.map((a, i) => (
            <motion.div key={a.topic}
              className="p-4 border-b border-border last:border-b-0 hover:bg-card-hover transition-colors cursor-pointer group"
              initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: i * 0.1, ease }} viewport={{ once: true }}>
              <div className="flex items-start gap-3">
                <motion.div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${a.sev === 'HIGH' ? 'bg-oppose' : a.sev === 'MED' ? 'bg-pro' : 'bg-text-tertiary'}`}
                  animate={a.sev === 'HIGH' ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 2, repeat: Infinity }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[14px] font-semibold text-text">{a.topic}</span>
                    <span className={`${M} text-[10px] text-text-tertiary shrink-0`}>{a.time}</span>
                  </div>
                  <p className={`${M} text-[12px] text-text-tertiary mt-1`}>{a.type}</p>
                  <div className="flex items-center gap-3 mt-2.5">
                    <span className={`${M} text-[10px] text-text-tertiary`}>Confidence: <span className="text-text font-medium">{a.conf}%</span></span>
                    <span className={`${M} text-[10px] text-text-tertiary`}>Geo: <span className="text-text font-medium">{a.geo}</span></span>
                    <span className={`${M} text-[10px] font-semibold px-2 py-0.5 rounded-full ${a.sevColor}`}>{a.sev}</span>
                    <span className="ml-auto text-separator group-hover:text-text-tertiary transition-colors">→</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="rounded-xl border border-border bg-bg px-5 py-3 flex items-center gap-6">
          <span className={`${M} text-[11px] text-text-tertiary`}>Threshold: <span className="text-text font-medium">2.0× velocity</span></span>
          <span className={`${M} text-[11px] text-text-tertiary`}>Region: <span className="text-text font-medium">All</span></span>
          <span className={`${M} text-[11px] text-text-tertiary`}>Severity: <span className="text-text font-medium">All</span></span>
        </div>
      </div>
    </AppFrame>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION 5.0 — API CODE inside AppFrame
   ═══════════════════════════════════════════════════════════ */

function ApiScreen() {
  const lines: [string, string][] = [
    ['GET /v1/velocity/ecb-rate-decision', 'text-[#71717a]'],
    ['', ''],
    ['{', 'text-[#71717a]'],
    ['  "topic": "ECB Rate Decision",', 'text-[#059669]'],
    ['  "velocity": 4.2,', 'text-[#2563eb]'],
    ['  "direction": "accelerating",', 'text-[#d97706]'],
    ['  "anomaly": true,', 'text-[#dc2626]'],
    ['  "signals_classified": 12847,', 'text-[#7c3aed]'],
    ['  "platforms": ["reddit", "x", "news"],', 'text-[#059669]'],
    ['  "stance_breakdown": {', 'text-[#71717a]'],
    ['    "support": 0.42,', 'text-[#059669]'],
    ['    "oppose": 0.31,', 'text-[#dc2626]'],
    ['    "uncertain": 0.27', 'text-[#d97706]'],
    ['  },', 'text-[#71717a]'],
    ['  "confidence": 0.94', 'text-[#2563eb]'],
    ['}', 'text-[#71717a]'],
  ]

  return (
    <div className="rounded-2xl border border-border overflow-hidden" style={{ boxShadow: '0 4px 40px rgba(0,0,0,0.06)' }}>
      <div className="flex items-center justify-between px-5 py-3 bg-bg border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-text" />
          <span className={`${M} text-[11px] font-semibold text-text`}>SAUT Enterprise</span>
        </div>
        <div className="flex gap-5">
          <span className={`${M} text-[11px] text-text-tertiary`}>REST API</span>
          <span className={`${M} text-[11px] text-text font-medium border-b-2 border-text pb-0.5`}>Response</span>
          <span className={`${M} text-[11px] text-text-tertiary`}>Webhooks</span>
        </div>
      </div>
      <div className="bg-[#0a0a0a] p-6 lg:p-8">
        <div className={`${M} text-[13px] leading-[1.8]`}>
          {lines.map(([text, color], i) => (
            <motion.div key={i} className={color} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.05, ease }} viewport={{ once: true }}>
              {text || '\u00A0'}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   CTA
   ═══════════════════════════════════════════════════════════ */

function CTA() {
  return (
    <section id="cta" className="py-[160px] lg:py-[200px] text-center">
      <div className="max-w-[900px] mx-auto px-6 lg:px-10">
        <motion.h2 className="text-[clamp(2.5rem,6vw,80px)] font-medium tracking-[-0.03em] leading-[1.1] text-text"
          initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} viewport={{ once: true }}>
          Built for the speed at which the world now operates.
        </motion.h2>
        <motion.div className="mt-12 flex flex-wrap gap-4 justify-center"
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15, ease }} viewport={{ once: true }}>
          <a href="mailto:enterprise@saut.app?subject=Enterprise Access" className="rounded-[10px] bg-text text-bg px-8 py-4 text-[15px] font-semibold hover:scale-[1.04] hover:shadow-xl transition-all duration-200">
            Request Enterprise Access
          </a>
          <Link href="/" className="rounded-[10px] border border-border text-muted px-8 py-4 text-[15px] font-semibold hover:border-separator hover:text-text transition-all duration-200">
            Explore Live Polls
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   PAGE COMPOSITION
   ═══════════════════════════════════════════════════════════ */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Nav />
      <Hero />
      <FeatureIntro />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <Section
        pill={['1.0', 'Ingest']}
        headline="Capture signals across every platform in real time"
        desc="Saut monitors Reddit, X, global news, and forums across regions and languages. It doesn't count mentions — it measures engagement acceleration."
        visual={<IngestScreen />}
        expandables={[
          { label: '1.1 Multi-platform monitoring', text: 'Continuous ingestion from Reddit, X, global news outlets, and forums. Real-time processing across multiple continents and languages — you see what people are saying now, not what they said an hour ago.' },
          { label: '1.2 Stance classification', text: 'Every post is classified into support, opposition, or uncertainty relative to the specific topic. Not just sentiment polarity — directional stance on the actual question being debated.' },
          { label: '1.3 Geographic tagging', text: 'Voices are tagged by origin geography when available. The same event triggers different reactions in different regions — Saut surfaces the divergence automatically.' },
        ]}
      />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <Section
        pill={['2.0', 'Measure']}
        headline="Track the speed of public reaction"
        desc="Sentiment velocity — not snapshots but trajectories. How fast opinion is changing, in what direction, and whether the pattern is historically unusual."
        visual={<VelocityScreen />}
        expandables={[
          { label: '2.1 Sentiment velocity curves', text: 'Time-series visualization showing how fast opinion is shifting — direction, acceleration, and deceleration rendered as a continuous signal, not periodic snapshots.' },
          { label: '2.2 Polarization indicators', text: 'Measures how divided opinion is, not just which side is winning. Increasing polarization on a topic is a fundamentally different signal than a consensus shift.' },
          { label: '2.3 Historical pattern matching', text: 'Every velocity reading is compared against historical baselines for similar event types. "Is this reaction speed normal?" becomes a quantifiable answer.' },
        ]}
      />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <Section
        pill={['3.0', 'Alert']}
        headline="Know when something breaks from the pattern"
        desc="Automatic anomaly detection when reaction patterns deviate from baselines. Early warning for reputational crises, policy backlash, and market-moving sentiment shifts."
        visual={<AlertsScreen />}
        expandables={[
          { label: '3.1 Anomaly detection', text: 'Statistical deviation detection compares current velocity against historical baselines. Alerts fire when patterns are genuinely unusual, not just when numbers move.' },
          { label: '3.2 Velocity thresholds', text: 'Set custom thresholds per topic, geography, or portfolio. Get notified when a specific signal crosses a velocity or polarization threshold you define.' },
          { label: '3.3 Real-time notifications', text: 'Alerts delivered via webhook, email, or Slack. Integrate directly into your existing monitoring infrastructure without switching tools.' },
        ]}
      />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <Section
        pill={['4.0', 'Understand']}
        headline="Intelligence for every decision-maker"
        desc="Newsrooms, enterprises, governments, and financial institutions each face different versions of the same problem: opinion moves faster than their ability to measure it."
        expandables={[
          { label: '4.1 Newsroom intelligence', text: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate.' },
          { label: '4.2 Enterprise early warning', text: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating before it becomes a headline.' },
          { label: '4.3 Government confidence monitoring', text: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without slow-cycle surveys.' },
          { label: '4.4 Financial sentiment alpha', text: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment acceleration against prediction markets for early directional signals.' },
        ]}
      />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <Section
        pill={['5.0', 'Integrate']}
        headline="Plug into your existing workflow"
        desc="API access, data exports, and enterprise integrations. Sentiment velocity as infrastructure, not just a product."
        visual={<ApiScreen />}
        expandables={[
          { label: '5.1 REST API', text: 'Programmatic access to polls, voices, sentiment data, and velocity metrics. Rate-limited by tier, authenticated via API key.' },
          { label: '5.2 Webhook alerts', text: 'Push real-time events to your infrastructure. New poll, vote threshold crossed, anomaly detected — delivered as structured JSON to your endpoint.' },
          { label: '5.3 Data exports', text: 'Export poll data as CSV or generate reports with velocity charts, source breakdowns, and geographic context.' },
        ]}
      />

      <CTA />
    </div>
  )
}
