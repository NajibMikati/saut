'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useInView, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

const ease = [0.16, 1, 0.3, 1] as const
const mono = 'font-[family-name:var(--font-geist-mono)]'

/* ────────────────────────────────────────────────────────────
   HOOKS
   ──────────────────────────────────────────────────────────── */

function useCounter(target: number, duration = 2) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [val, setVal] = useState(0)

  useEffect(() => {
    if (!inView) return
    let t = 0
    const step = target / (duration * 60)
    const id = setInterval(() => {
      t += step
      if (t >= target) { setVal(target); clearInterval(id) }
      else setVal(Math.floor(t))
    }, 1000 / 60)
    return () => clearInterval(id)
  }, [inView, target, duration])

  return { ref, val }
}

function Counter({ target, duration, suffix = '', className = '' }: { target: number; duration?: number; suffix?: string; className?: string }) {
  const { ref, val } = useCounter(target, duration)
  return <span ref={ref} className={className}>{val.toLocaleString()}{suffix}</span>
}

/* ────────────────────────────────────────────────────────────
   NAV — sticky, blurs on scroll, matches B2C
   ──────────────────────────────────────────────────────────── */

function Nav() {
  const [s, setS] = useState(false)
  useEffect(() => {
    const f = () => setS(window.scrollY > 20)
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])

  return (
    <header className="fixed top-0 inset-x-0 z-50 transition-all duration-300" style={{
      backgroundColor: s ? 'rgba(255,255,255,0.8)' : 'transparent',
      backdropFilter: s ? 'blur(20px) saturate(180%)' : 'none',
      WebkitBackdropFilter: s ? 'blur(20px) saturate(180%)' : 'none',
      borderBottom: s ? '1px solid var(--color-border)' : '1px solid transparent',
    }}>
      <div className="mx-auto flex h-[56px] max-w-[1120px] items-center justify-between px-6">
        <Link href="/"><Logo variant="full" /></Link>
        <nav className="hidden sm:flex items-center gap-7">
          {([['Product', '/'], ['Enterprise', '/enterprise'], ['About', '/about']] as const).map(([l, h]) => (
            <Link key={l} href={h} className="text-[13px] text-muted hover:text-text transition-colors duration-200">{l}</Link>
          ))}
        </nav>
        <a href="#cta" className="rounded-full bg-text text-bg px-5 py-[7px] text-[13px] font-medium hover:opacity-90 transition-opacity">Request Access</a>
      </div>
    </header>
  )
}

/* ────────────────────────────────────────────────────────────
   HERO — the "holy shit" moment
   ──────────────────────────────────────────────────────────── */

const WORDS = ['newsrooms', 'enterprises', 'governments', 'institutions']

function Hero() {
  const [wi, setWi] = useState(0)
  useEffect(() => { const id = setInterval(() => setWi(i => (i + 1) % WORDS.length), 3000); return () => clearInterval(id) }, [])

  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const dashY = useTransform(scrollYProgress, [0, 1], [0, 120])

  return (
    <section ref={ref} className="relative min-h-screen flex items-center overflow-hidden">
      <div className="mx-auto max-w-[1120px] w-full px-6 grid lg:grid-cols-[1fr,1fr] gap-16 lg:gap-20 items-center pt-28 pb-20 lg:pt-0 lg:pb-0">
        {/* Text */}
        <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, ease }}>
          <p className={`${mono} text-[11px] tracking-[0.2em] uppercase text-text-tertiary mb-6`}>Enterprise Intelligence</p>
          <h1 className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-bold tracking-[-0.035em] leading-[1.06] text-text">
            The sentiment intelligence{' '}
            <br className="hidden lg:block" />
            platform for{' '}
            <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.14em', verticalAlign: 'baseline' }}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={WORDS[wi]}
                  className="absolute left-0 whitespace-nowrap text-text-tertiary"
                  initial={{ opacity: 0, y: 30, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -30, filter: 'blur(4px)' }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                >
                  {WORDS[wi]}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>
          <p className="mt-7 text-[17px] leading-[1.7] text-text-secondary max-w-[420px]">
            Measure how fast the world is reacting — not just what it thinks.
          </p>
          <div className="mt-10 flex flex-wrap gap-3.5">
            <a href="#cta" className="rounded-full bg-text text-bg px-7 py-3 text-[14px] font-medium hover:opacity-90 transition-opacity">
              Request Enterprise Access
            </a>
            <Link href="/" className="rounded-full border border-border text-text-secondary px-7 py-3 text-[14px] font-medium hover:bg-card-hover hover:text-text transition-all">
              Explore Live Polls →
            </Link>
          </div>
        </motion.div>

        {/* Animated dashboard */}
        <motion.div style={{ y: dashY }} className="perspective-[1200px]">
          <Dashboard />
        </motion.div>
      </div>
    </section>
  )
}

/* ── Dashboard component ────────────────────────────────── */

function Dashboard() {
  return (
    <motion.div
      className="rounded-2xl border border-border bg-card overflow-hidden select-none"
      style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.02), 0 4px 32px rgba(0,0,0,0.08)' }}
      initial={{ opacity: 0, x: 70, rotateY: -6 }}
      animate={{ opacity: 1, x: 0, rotateY: 0 }}
      transition={{ duration: 1.1, ease, delay: 0.2 }}
    >
      {/* Chrome */}
      <div className="flex items-center gap-2 px-5 py-3 border-b border-border">
        <div className="flex gap-[6px]">
          <i className="w-[10px] h-[10px] rounded-full bg-separator" />
          <i className="w-[10px] h-[10px] rounded-full bg-separator" />
          <i className="w-[10px] h-[10px] rounded-full bg-separator" />
        </div>
        <span className={`${mono} text-[10px] text-text-tertiary ml-3`}>SAUT Enterprise</span>
        <div className="ml-auto flex gap-5">
          {['Overview', 'Velocity', 'Alerts'].map((t, i) => (
            <span key={t} className={`text-[11px] font-medium ${i === 0 ? 'text-text' : 'text-separator'}`}>{t}</span>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* SVG velocity curves */}
        <div>
          <svg viewBox="0 0 480 140" className="w-full" fill="none">
            {[0, 35, 70, 105, 140].map(y => <line key={y} x1="0" y1={y} x2="480" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
            <motion.path d="M0 110 C60 100,90 30,150 50 S240 10,310 35 S420 8,480 22" stroke="var(--color-text)" strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'easeOut', delay: 0.6 }} />
            <motion.path d="M0 70 C70 78,120 100,180 90 S270 115,340 105 S430 120,480 100" stroke="var(--color-text-tertiary)" strokeWidth="1.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'easeOut', delay: 0.9 }} />
            <motion.path d="M0 90 C50 86,110 94,170 88 S250 92,310 85 S400 90,480 80" stroke="var(--color-separator)" strokeWidth="1" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: 'easeOut', delay: 1.2 }} />
            <motion.circle cx="310" cy="35" r="3.5" fill="var(--color-text)" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 2.2, duration: 0.4, ease }} />
          </svg>
          <div className="flex gap-5 mt-2">
            {[['var(--color-text)', 'Support'], ['var(--color-text-tertiary)', 'Opposition'], ['var(--color-separator)', 'Uncertain']].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1.5 text-[9px] text-text-tertiary">
                <span className="w-3 h-[2px] rounded-full inline-block" style={{ background: c }} />{l}
              </span>
            ))}
          </div>
        </div>

        {/* Stat row */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'Velocity', value: '4.2×', d: 0 },
            { label: 'Signals', counter: 12847, d: 0.15 },
            { label: 'Platforms', counter: 14, d: 0.3 },
          ].map((s, i) => (
            <motion.div key={s.label} className="rounded-xl bg-bg p-3 border border-border" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 1.6 + s.d, ease }}>
              <p className={`${mono} text-[9px] text-text-tertiary mb-0.5`}>{s.label}</p>
              <p className="text-[14px] font-semibold text-text tabular-nums">
                {s.counter !== undefined ? <Counter target={s.counter} duration={1.8} /> : s.value}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Feed rows */}
        <div className="space-y-1.5">
          {[
            { dot: 'bg-support', label: 'EU Trade Policy', tag: 'Accelerating' },
            { dot: 'bg-oppose', label: 'Tech Earnings', tag: 'Decelerating' },
            { dot: 'bg-support', label: 'Climate Accord', tag: 'Steady' },
            { dot: 'bg-[#f59e0b]', label: 'Rate Decision', tag: 'Polarizing' },
          ].map((r, i) => (
            <motion.div key={r.label} className="flex items-center gap-3 rounded-lg bg-bg border border-border px-3 py-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 2.2 + i * 0.18, ease }}>
              <span className={`w-[6px] h-[6px] rounded-full shrink-0 ${r.dot}`} />
              <span className="text-[11px] font-medium text-text flex-1 truncate">{r.label}</span>
              <span className={`${mono} text-[9px] text-text-tertiary`}>{r.tag}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/* ────────────────────────────────────────────────────────────
   FIG CARDS
   ──────────────────────────────────────────────────────────── */

function FigCards() {
  const cards = [
    { fig: 'FIG 0.2', title: 'Velocity over volume', body: 'We measure how fast things are changing, not how big the pile is.' },
    { fig: 'FIG 0.3', title: 'Signal over noise', body: 'Every feature makes the signal clearer, not louder.' },
    { fig: 'FIG 0.4', title: 'Neutral by design', body: 'Infrastructure, not editorial. Every position represented fairly.' },
  ]

  return (
    <section className="py-32 md:py-44 bg-bg">
      <div className="max-w-[1120px] mx-auto px-6">
        <motion.h2
          className="text-[clamp(1.75rem,4vw,3rem)] font-bold tracking-[-0.03em] leading-[1.12]"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          viewport={{ once: true }}
        >
          <span className="text-text">A new category of intelligence infrastructure.</span>{' '}
          <span className="text-text-tertiary">Built for the speed at which the world now operates.</span>
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-4 mt-16">
          {cards.map((c, i) => (
            <motion.div
              key={c.fig}
              className="rounded-2xl border border-border bg-card p-7 hover:border-separator transition-all duration-300 cursor-pointer group"
              style={{ boxShadow: '0 0 0 0 transparent' }}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6, boxShadow: '0 12px 40px rgba(0,0,0,0.06)' }}
              transition={{ duration: 0.6, delay: i * 0.1, ease }}
              viewport={{ once: true }}
            >
              <span className={`${mono} text-[10px] text-text-tertiary tracking-wider`}>{c.fig}</span>
              <h3 className="text-[17px] font-semibold text-text mt-5 mb-2 group-hover:tracking-[-0.01em] transition-all duration-300">{c.title}</h3>
              <p className="text-[14px] text-text-secondary leading-relaxed">{c.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ────────────────────────────────────────────────────────────
   SECTION PRIMITIVES
   ──────────────────────────────────────────────────────────── */

function SectionPill({ number, label }: { number: string; label: string }) {
  return (
    <motion.div
      className="inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-5 py-[9px] cursor-pointer hover:border-separator hover:shadow-sm transition-all duration-200"
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
    >
      <span className={`${mono} text-[12px] font-semibold text-text`}>{number}</span>
      <span className={`${mono} text-[12px] text-text-tertiary`}>{label}</span>
      <span className="text-separator text-[12px]">→</span>
    </motion.div>
  )
}

function Expandable({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border">
      <motion.button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-[18px] text-left cursor-pointer group"
        whileHover={{ x: 4 }}
        transition={{ duration: 0.15 }}
      >
        <span className={`${mono} text-[14px] ${open ? 'text-text' : 'text-muted'} group-hover:text-text transition-colors duration-200`}>
          {label}
        </span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-text-tertiary text-lg font-light"
        >+</motion.span>
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ height: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }, opacity: { duration: 0.25 } }}
            className="overflow-hidden"
          >
            <div className="pb-5 text-[14px] text-text-secondary leading-[1.7] max-w-xl">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ pill, headline, desc, visual, features, alt }: {
  pill: [string, string]
  headline: string
  desc: string
  visual?: ReactNode
  features: { label: string; text: string }[]
  alt?: boolean
}) {
  return (
    <section className={`py-32 md:py-44 ${alt ? 'bg-bg' : 'bg-card'}`}>
      <div className="max-w-[1120px] mx-auto px-6">
        {/* Headline block */}
        <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} viewport={{ once: true }}>
          <h2 className="text-[clamp(1.75rem,4.5vw,3.5rem)] font-bold tracking-[-0.035em] text-text leading-[1.06] max-w-3xl">
            {headline}
          </h2>
          <p className="mt-6 text-[16px] sm:text-[17px] text-text-secondary leading-[1.75] max-w-xl">{desc}</p>
        </motion.div>

        {/* Pill */}
        <motion.div className="mt-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.12 }} viewport={{ once: true }}>
          <SectionPill number={pill[0]} label={pill[1]} />
        </motion.div>

        {/* Visual */}
        {visual && (
          <motion.div
            className="mt-14"
            initial={{ opacity: 0, y: 60, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, delay: 0.2, ease }}
            viewport={{ once: true }}
          >
            {visual}
          </motion.div>
        )}

        {/* Expandable features */}
        <motion.div className="mt-14 border-t border-border" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }} viewport={{ once: true }}>
          {features.map(f => <Expandable key={f.label} label={f.label}>{f.text}</Expandable>)}
        </motion.div>
      </div>
    </section>
  )
}

/* ────────────────────────────────────────────────────────────
   SECTION VISUALS
   ──────────────────────────────────────────────────────────── */

function IngestViz() {
  const platforms = [
    { name: 'Reddit', letter: 'R', delay: 0 },
    { name: 'X', letter: 'X', delay: 0.12 },
    { name: 'News', letter: 'N', delay: 0.24 },
    { name: 'Forums', letter: 'F', delay: 0.36 },
  ]

  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 overflow-hidden" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 8px 32px rgba(0,0,0,0.05)' }}>
      <div className="flex items-center justify-between mb-7">
        <span className={`${mono} text-[10px] text-text-tertiary tracking-widest`}>LIVE INGESTION</span>
        <motion.div className="w-[7px] h-[7px] rounded-full bg-support" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
      </div>

      <div className="space-y-3">
        {platforms.map(p => (
          <motion.div
            key={p.name}
            className="flex items-center gap-4 p-4 rounded-xl bg-bg border border-border"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: p.delay, ease }}
            viewport={{ once: true }}
          >
            <div className="w-9 h-9 rounded-lg bg-text flex items-center justify-center text-bg text-[11px] font-bold shrink-0">{p.letter}</div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-text">{p.name}</p>
              <p className={`${mono} text-[10px] text-text-tertiary`}>Classifying signals...</p>
            </div>
            <div className="w-28 h-[5px] bg-border rounded-full overflow-hidden shrink-0">
              <motion.div className="h-full bg-text rounded-full" initial={{ width: '0%' }} whileInView={{ width: '100%' }} transition={{ duration: 1.8, delay: p.delay + 0.4, ease: 'easeOut' }} viewport={{ once: true }} />
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div className="mt-7 pt-5 border-t border-border flex items-center justify-between" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ delay: 1.2 }} viewport={{ once: true }}>
        <span className={`${mono} text-[10px] text-text-tertiary tracking-wider`}>SIGNALS CLASSIFIED</span>
        <Counter target={12847} className={`${mono} text-[13px] font-semibold text-text`} />
      </motion.div>
    </div>
  )
}

function VelocityViz() {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 8px 32px rgba(0,0,0,0.05)' }}>
      <div className="flex items-center justify-between mb-5">
        <span className={`${mono} text-[10px] text-text-tertiary tracking-widest`}>SENTIMENT VELOCITY</span>
        <div className="flex gap-5">
          {[['var(--color-text)', 'Support'], ['var(--color-text-tertiary)', 'Opposition'], ['var(--color-separator)', 'Uncertain']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-1.5 text-[10px] text-text-tertiary">
              <span className="w-3 h-[2px] rounded-full inline-block" style={{ background: c }} />{l}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 480 180" className="w-full" fill="none">
        {[0, 45, 90, 135, 180].map(y => <line key={y} x1="0" y1={y} x2="480" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
        <motion.path d="M0 130 C60 120,100 40,160 60 S250 15,320 38 S420 10,480 28" stroke="var(--color-text)" strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.4, ease: 'easeOut' }} viewport={{ once: true }} />
        <motion.path d="M0 80 C70 88,130 110,190 98 S280 130,350 118 S440 135,480 112" stroke="var(--color-text-tertiary)" strokeWidth="1.8" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.4, ease: 'easeOut', delay: 0.3 }} viewport={{ once: true }} />
        <motion.path d="M0 105 C50 100,120 112,180 106 S270 110,330 102 S420 108,480 96" stroke="var(--color-separator)" strokeWidth="1.2" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.4, ease: 'easeOut', delay: 0.6 }} viewport={{ once: true }} />
        <motion.circle cx="320" cy="38" r="4" fill="var(--color-text)" initial={{ scale: 0, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} transition={{ delay: 2, duration: 0.4 }} viewport={{ once: true }} />
      </svg>

      <div className="mt-6 pt-5 border-t border-border grid grid-cols-3 gap-4">
        {[
          { l: 'Velocity', v: '4.2×', s: 'above baseline', d: 0 },
          { l: 'Direction', v: '↑ Accelerating', s: 'last 2 hours', d: 0.1 },
          { l: 'Anomaly', v: 'High', s: 'vs historical', d: 0.2 },
        ].map(x => (
          <motion.div key={x.l} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: x.d, ease }} viewport={{ once: true }}>
            <p className={`${mono} text-[10px] text-text-tertiary mb-1`}>{x.l}</p>
            <p className="text-[17px] font-semibold text-text">{x.v}</p>
            <p className="text-[11px] text-text-tertiary mt-0.5">{x.s}</p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function AlertViz() {
  const alerts = [
    { topic: 'EU Trade Policy', type: 'Velocity Spike', sev: 'high', time: '2m ago' },
    { topic: 'Tech Earnings', type: 'Polarization Shift', sev: 'med', time: '8m ago' },
    { topic: 'Central Bank Statement', type: 'Pattern Match', sev: 'high', time: '14m ago' },
  ]
  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 8px 32px rgba(0,0,0,0.05)' }}>
      <div className="flex items-center justify-between mb-6">
        <span className={`${mono} text-[10px] text-text-tertiary tracking-widest`}>ANOMALY ALERTS</span>
        <motion.span className={`${mono} text-[10px] font-medium text-oppose bg-oppose/10 px-2 py-0.5 rounded-full`} animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>3 active</motion.span>
      </div>
      <div className="space-y-2.5">
        {alerts.map((a, i) => (
          <motion.div
            key={a.topic}
            className="flex items-center gap-4 p-4 rounded-xl border border-border hover:border-separator hover:shadow-sm transition-all duration-200 cursor-pointer group"
            initial={{ opacity: 0, x: -24, scale: 0.98 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: i * 0.12, ease }}
            viewport={{ once: true }}
          >
            <motion.div className={`w-2 h-2 rounded-full shrink-0 ${a.sev === 'high' ? 'bg-oppose' : 'bg-[#f59e0b]'}`} animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }} />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-text group-hover:tracking-[-0.01em] transition-all">{a.topic}</p>
              <p className={`${mono} text-[10px] text-text-tertiary`}>{a.type}</p>
            </div>
            <span className={`${mono} text-[10px] text-text-tertiary shrink-0`}>{a.time}</span>
            <span className="text-separator group-hover:text-text-tertiary transition-colors">→</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function ApiViz() {
  const lines: [string, string][] = [
    ['{', 'text-muted'],
    ['  "topic": "ECB Rate Decision",', 'text-support'],
    ['  "velocity": 4.2,', 'text-accent'],
    ['  "direction": "accelerating",', 'text-[#f59e0b]'],
    ['  "anomaly": true,', 'text-oppose'],
    ['  "signals": 12847,', 'text-enterprise'],
    ['  "platforms": ["reddit","x","news"]', 'text-support'],
    ['}', 'text-muted'],
  ]
  return (
    <div className="rounded-2xl bg-[#0a0a0a] border border-[#262626] p-5 sm:p-6 overflow-hidden" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1), 0 8px 32px rgba(0,0,0,0.2)' }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="flex gap-[6px]"><i className="w-[10px] h-[10px] rounded-full bg-[#333]" /><i className="w-[10px] h-[10px] rounded-full bg-[#333]" /><i className="w-[10px] h-[10px] rounded-full bg-[#333]" /></div>
        <span className="ml-3 font-[family-name:var(--font-geist-mono)] text-[10px] text-[#555]">api.saut.app/v1/velocity</span>
      </div>
      <div className="font-[family-name:var(--font-geist-mono)] text-[13px] leading-7">
        {lines.map(([text, color], i) => (
          <motion.div key={i} className={color} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.08 }} viewport={{ once: true }}>{text}</motion.div>
        ))}
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────
   CTA
   ──────────────────────────────────────────────────────────── */

function CTA() {
  return (
    <section id="cta" className="py-36 md:py-52 bg-card text-center">
      <div className="max-w-3xl mx-auto px-6">
        <motion.h2
          className="text-[clamp(1.75rem,4.5vw,3.5rem)] font-bold tracking-[-0.035em] text-text leading-[1.08]"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          viewport={{ once: true }}
        >
          Built for the speed at which the world now operates.
        </motion.h2>
        <motion.div
          className="mt-10 flex flex-col sm:flex-row gap-3.5 justify-center"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          viewport={{ once: true }}
        >
          <a href="mailto:enterprise@saut.app?subject=Enterprise Access" className="rounded-full bg-text text-bg px-8 py-3.5 text-[14px] font-medium hover:opacity-90 transition-opacity">
            Request Enterprise Access
          </a>
          <Link href="/" className="rounded-full border border-border text-text-secondary px-8 py-3.5 text-[14px] font-medium hover:bg-card-hover hover:text-text transition-all">
            Explore Live Polls
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

/* ────────────────────────────────────────────────────────────
   PAGE
   ──────────────────────────────────────────────────────────── */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-card text-text">
      <Nav />
      <Hero />
      <FigCards />

      <Section
        pill={['1.0', 'Ingest']}
        headline="Capture signals across platforms in real time"
        desc="Saut monitors Reddit, X, global news, and forums across regions and languages. It doesn't count mentions — it measures engagement acceleration."
        visual={<IngestViz />}
        features={[
          { label: '1.1 Multi-platform monitoring', text: 'Saut continuously monitors Reddit, X, global news wires, and forums. Posts are fetched in real time, not batched — you see what people are saying now, not what they said an hour ago.' },
          { label: '1.2 Stance classification', text: 'Every post is classified into support, opposition, or uncertainty relative to the specific topic. Not just sentiment polarity — directional stance on the actual question being debated.' },
          { label: '1.3 Geographic tagging', text: 'Voices are tagged by origin geography when available. The same event triggers different reactions in different regions — Saut surfaces the divergence.' },
        ]}
      />

      <Section
        pill={['2.0', 'Measure']}
        headline="Track the speed of public reaction"
        desc="Sentiment velocity — not snapshots but trajectories. How fast opinion is changing, in what direction, and whether the pattern is historically unusual."
        alt
        visual={<VelocityViz />}
        features={[
          { label: '2.1 Sentiment velocity curves', text: 'Time-series visualization showing how fast opinion is shifting — direction, acceleration, and deceleration rendered as a continuous signal, not periodic snapshots.' },
          { label: '2.2 Polarization indicators', text: 'Measures how divided opinion is, not just which side is winning. Increasing polarization on a topic is a fundamentally different signal than a consensus shift.' },
          { label: '2.3 Historical pattern matching', text: 'Every velocity reading is compared against historical baselines for similar event types. "Is this reaction speed normal?" becomes a quantifiable answer.' },
        ]}
      />

      <Section
        pill={['3.0', 'Alert']}
        headline="Know when something breaks from the pattern"
        desc="Automatic anomaly detection when reaction patterns deviate from baselines. Early warning for reputational crises, policy backlash, and market-moving sentiment shifts."
        visual={<AlertViz />}
        features={[
          { label: '3.1 Anomaly detection', text: 'Statistical deviation detection compares current velocity against historical baselines. Alerts fire when patterns are genuinely unusual, not just when numbers move.' },
          { label: '3.2 Velocity thresholds', text: 'Set custom thresholds per topic, geography, or portfolio. Get notified when a specific signal crosses a velocity or polarization threshold you define.' },
          { label: '3.3 Real-time notifications', text: 'Alerts delivered via webhook, email, or Slack. Integrate directly into your existing monitoring infrastructure without switching tools.' },
        ]}
      />

      <Section
        pill={['4.0', 'Understand']}
        headline="Intelligence for every decision-maker"
        desc="Newsrooms, enterprises, governments, and financial institutions each face different versions of the same problem: opinion moves faster than their ability to measure it."
        alt
        features={[
          { label: '4.1 Newsroom intelligence', text: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate.' },
          { label: '4.2 Enterprise early warning', text: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating before it becomes a headline.' },
          { label: '4.3 Government confidence monitoring', text: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without slow-cycle surveys.' },
          { label: '4.4 Financial sentiment alpha', text: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment acceleration against prediction markets for early directional signals.' },
        ]}
      />

      <Section
        pill={['5.0', 'Integrate']}
        headline="Plug into your existing workflow"
        desc="API access, data exports, and enterprise integrations. Sentiment velocity as infrastructure, not just a product."
        visual={<ApiViz />}
        features={[
          { label: '5.1 REST API', text: 'Programmatic access to polls, voices, sentiment data, and velocity metrics. Rate-limited by tier, authenticated via API key.' },
          { label: '5.2 Webhook alerts', text: 'Push real-time events to your infrastructure. New poll, vote threshold crossed, anomaly detected — delivered as structured JSON to your endpoint.' },
          { label: '5.3 Data exports', text: 'Export poll data as CSV or generate reports with velocity charts, source breakdowns, and geographic context.' },
        ]}
      />

      <CTA />
    </div>
  )
}
