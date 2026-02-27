'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useInView, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

const ease = [0.16, 1, 0.3, 1] as const
const M = 'font-[family-name:var(--font-geist-mono)]'

function Counter({ target, duration = 2, suffix = '', className = '' }: { target: number; duration?: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!inView) return
    let t = 0
    const step = target / (duration * 60)
    const id = setInterval(() => { t += step; if (t >= target) { setVal(target); clearInterval(id) } else setVal(Math.floor(t)) }, 1000 / 60)
    return () => clearInterval(id)
  }, [inView, target, duration])
  return <span ref={ref} className={className}>{val.toLocaleString()}{suffix}</span>
}

/* ═══════════════════════════════════════════════════════════════
   NAV — 64px, sticky, blur
   ═══════════════════════════════════════════════════════════════ */

function Nav() {
  const [s, setS] = useState(false)
  useEffect(() => {
    const f = () => setS(window.scrollY > 20)
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])

  return (
    <header className="fixed top-0 inset-x-0 z-50 transition-all duration-300" style={{
      backgroundColor: s ? 'rgba(255,255,255,0.82)' : 'transparent',
      backdropFilter: s ? 'blur(20px) saturate(180%)' : 'none',
      WebkitBackdropFilter: s ? 'blur(20px) saturate(180%)' : 'none',
      borderBottom: s ? '1px solid var(--color-border)' : '1px solid transparent',
    }}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
        <Link href="/"><Logo variant="full" /></Link>
        <nav className="hidden sm:flex items-center gap-8">
          {([['Product', '/'], ['Enterprise', '/enterprise'], ['About', '/about']] as const).map(([l, h]) => (
            <Link key={l} href={h} className="text-[14px] text-muted hover:text-text transition-colors duration-200">{l}</Link>
          ))}
        </nav>
        <a href="#cta" className="rounded-lg bg-text text-bg px-5 py-2 text-[13px] font-semibold hover:opacity-90 transition-opacity">Request Access</a>
      </div>
    </header>
  )
}

/* ═══════════════════════════════════════════════════════════════
   HERO
   ═══════════════════════════════════════════════════════════════ */

const WORDS = ['newsrooms', 'enterprises', 'governments', 'institutions']

function Hero() {
  const [wi, setWi] = useState(0)
  useEffect(() => { const id = setInterval(() => setWi(i => (i + 1) % WORDS.length), 3000); return () => clearInterval(id) }, [])

  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const dashY = useTransform(scrollYProgress, [0, 1], [0, 140])

  return (
    <section ref={ref} className="relative min-h-screen flex items-center overflow-hidden">
      <div className="mx-auto max-w-[1200px] w-full px-6 grid lg:grid-cols-[1.1fr,1fr] gap-12 lg:gap-20 items-center pt-28 pb-20 lg:pt-0 lg:pb-0">
        <motion.div initial={{ opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, ease }}>
          <p className={`${M} text-[12px] tracking-[0.2em] uppercase text-text-tertiary mb-7`}>Enterprise Intelligence</p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[600] tracking-[-0.04em] leading-[1.05] text-text">
            The sentiment{' '}
            <br className="hidden md:block" />
            intelligence platform{' '}
            <br className="hidden md:block" />
            for{' '}
            <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.12em', verticalAlign: 'baseline' }}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={WORDS[wi]}
                  className="absolute left-0 whitespace-nowrap text-text-tertiary"
                  initial={{ opacity: 0, y: 36, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -36, filter: 'blur(6px)' }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}
                >
                  {WORDS[wi]}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>
          <p className="mt-8 text-[18px] leading-[1.7] text-muted max-w-[440px]">
            Measure how fast the world is reacting — not just what it thinks.
          </p>
          <div className="mt-12 flex flex-wrap gap-4">
            <a href="#cta" className="rounded-lg bg-text text-bg px-8 py-3.5 text-[15px] font-semibold hover:opacity-90 transition-opacity">
              Request Enterprise Access
            </a>
            <Link href="/" className="rounded-lg border border-border text-text-secondary px-8 py-3.5 text-[15px] font-medium hover:border-separator hover:text-text transition-all">
              Explore Live Polls →
            </Link>
          </div>
        </motion.div>

        <motion.div style={{ y: dashY }} className="perspective-[1400px]">
          <HeroDashboard />
        </motion.div>
      </div>
    </section>
  )
}

function HeroDashboard() {
  return (
    <motion.div
      className="rounded-3xl border border-border bg-card overflow-hidden select-none"
      style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.03), 0 8px 40px rgba(0,0,0,0.08), 0 24px 80px rgba(0,0,0,0.06)' }}
      initial={{ opacity: 0, x: 80, rotateY: -8 }}
      animate={{ opacity: 1, x: 0, rotateY: 0 }}
      transition={{ duration: 1.2, ease, delay: 0.3 }}
    >
      <div className="flex items-center gap-2.5 px-6 py-4 border-b border-border">
        <div className="flex gap-[7px]">
          <i className="w-[11px] h-[11px] rounded-full bg-separator" />
          <i className="w-[11px] h-[11px] rounded-full bg-separator" />
          <i className="w-[11px] h-[11px] rounded-full bg-separator" />
        </div>
        <span className={`${M} text-[11px] text-text-tertiary ml-4`}>SAUT Enterprise</span>
        <div className="ml-auto flex gap-6">
          {['Overview', 'Velocity', 'Alerts'].map((t, i) => (
            <span key={t} className={`text-[12px] font-medium ${i === 0 ? 'text-text' : 'text-separator'}`}>{t}</span>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        <svg viewBox="0 0 480 150" className="w-full" fill="none">
          {[0, 37, 75, 112, 150].map(y => <line key={y} x1="0" y1={y} x2="480" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
          <motion.path d="M0 115 C60 105,90 32,150 55 S240 12,310 38 S420 10,480 25" stroke="var(--color-text)" strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 0.7 }} />
          <motion.path d="M0 72 C70 80,120 105,180 94 S270 118,340 108 S430 125,480 105" stroke="var(--color-text-tertiary)" strokeWidth="1.8" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 1 }} />
          <motion.path d="M0 94 C50 90,110 98,170 92 S250 96,310 88 S400 94,480 84" stroke="var(--color-separator)" strokeWidth="1.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 1.3 }} />
          <motion.circle cx="310" cy="38" r="4" fill="var(--color-text)" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 2.5, duration: 0.4 }} />
          <motion.line x1="310" y1="38" x2="310" y2="150" stroke="var(--color-border)" strokeWidth="1" strokeDasharray="3 3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6, duration: 0.3 }} />
        </svg>

        <div className="flex gap-6 mt-1">
          {[['var(--color-text)', 'Supportive'], ['var(--color-text-tertiary)', 'Critical'], ['var(--color-separator)', 'Neutral']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-2 text-[10px] text-text-tertiary">
              <span className="w-4 h-[2px] rounded-full inline-block" style={{ background: c }} />{l}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Velocity', value: '4.2×', d: 0 },
            { label: 'Signals', ct: 12847, d: 0.15 },
            { label: 'Platforms', ct: 14, d: 0.3 },
          ].map(s => (
            <motion.div key={s.label} className="rounded-xl bg-bg p-3.5 border border-border" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 1.8 + s.d, ease }}>
              <p className={`${M} text-[10px] text-text-tertiary mb-1`}>{s.label}</p>
              <p className="text-[16px] font-semibold text-text tabular-nums">
                {s.ct !== undefined ? <Counter target={s.ct} duration={1.8} /> : s.value}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="space-y-2">
          {[
            { dot: 'bg-support', label: 'EU Trade Policy Reaction', tag: 'Accelerating' },
            { dot: 'bg-oppose', label: 'Tech Earnings Sentiment', tag: 'Decelerating' },
            { dot: 'bg-support', label: 'Climate Summit Response', tag: 'Steady' },
            { dot: 'bg-[#f59e0b]', label: 'Central Bank Decision', tag: 'Polarizing' },
          ].map((r, i) => (
            <motion.div key={r.label} className="flex items-center gap-3 rounded-xl bg-bg border border-border px-4 py-2.5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 2.4 + i * 0.18, ease }}>
              <span className={`w-[7px] h-[7px] rounded-full shrink-0 ${r.dot}`} />
              <span className="text-[12px] font-medium text-text flex-1 truncate">{r.label}</span>
              <span className={`${M} text-[10px] text-text-tertiary`}>{r.tag}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   FIG CARDS — with geometric SVG illustrations
   ═══════════════════════════════════════════════════════════════ */

function FigCards() {
  const cards = [
    { fig: 'FIG 0.2', title: 'Velocity over volume', body: 'We measure how fast things are changing, not how big the pile is.', svg: <VelocityIcon /> },
    { fig: 'FIG 0.3', title: 'Signal over noise', body: 'Every feature makes the signal clearer, not louder.', svg: <SignalIcon /> },
    { fig: 'FIG 0.4', title: 'Neutral by design', body: 'Infrastructure, not editorial. Every position represented fairly.', svg: <NeutralIcon /> },
  ]

  return (
    <section className="py-36 md:py-52 bg-bg">
      <div className="max-w-[1200px] mx-auto px-6">
        <motion.h2
          className="text-[clamp(2rem,4.5vw,3.5rem)] font-[600] tracking-[-0.03em] leading-[1.1] max-w-4xl"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
          viewport={{ once: true }}
        >
          <span className="text-text">A new category of intelligence infrastructure.</span>{' '}
          <span className="text-text-tertiary">Built for the speed at which the world now operates.</span>
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-5 mt-20">
          {cards.map((c, i) => (
            <motion.div
              key={c.fig}
              className="rounded-3xl border border-border bg-card p-10 cursor-pointer group relative overflow-hidden"
              style={{ minHeight: 380 }}
              initial={{ opacity: 0, y: 44 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -8, boxShadow: '0 20px 60px rgba(0,0,0,0.07)', borderColor: 'var(--color-separator)' }}
              transition={{ duration: 0.6, delay: i * 0.12, ease }}
              viewport={{ once: true }}
            >
              <span className={`${M} text-[11px] text-text-tertiary tracking-wider`}>{c.fig}</span>

              <div className="mt-6 mb-8 h-[140px] flex items-center justify-center opacity-[0.12] group-hover:opacity-[0.2] transition-opacity duration-500">
                {c.svg}
              </div>

              <h3 className="text-[20px] font-semibold text-text mb-3">{c.title}</h3>
              <p className="text-[15px] text-text-secondary leading-[1.65]">{c.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function VelocityIcon() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 90 C30 85,40 30,60 50 S80 15,110 25" strokeLinecap="round" />
      <path d="M10 70 C35 75,55 90,80 80 S100 95,110 85" strokeLinecap="round" opacity="0.5" />
      <circle cx="60" cy="50" r="3" fill="currentColor" stroke="none" />
      <line x1="60" y1="50" x2="60" y2="100" strokeDasharray="2 4" opacity="0.3" />
    </svg>
  )
}

function SignalIcon() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="15" y="70" width="12" height="40" rx="3" />
      <rect x="35" y="50" width="12" height="60" rx="3" />
      <rect x="55" y="25" width="12" height="85" rx="3" />
      <rect x="75" y="40" width="12" height="70" rx="3" />
      <rect x="95" y="55" width="12" height="55" rx="3" />
      <path d="M10 35 L110 35" strokeDasharray="3 6" opacity="0.3" />
    </svg>
  )
}

function NeutralIcon() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="60" cy="60" r="40" />
      <circle cx="60" cy="60" r="25" opacity="0.5" />
      <circle cx="60" cy="60" r="10" opacity="0.3" />
      <line x1="60" y1="15" x2="60" y2="105" strokeDasharray="2 4" opacity="0.2" />
      <line x1="15" y1="60" x2="105" y2="60" strokeDasharray="2 4" opacity="0.2" />
    </svg>
  )
}

/* ═══════════════════════════════════════════════════════════════
   SECTION SYSTEM
   ═══════════════════════════════════════════════════════════════ */

function SectionPill({ number, label }: { number: string; label: string }) {
  return (
    <motion.div
      className="inline-flex items-center gap-3 rounded-full border border-border bg-card px-6 py-2.5 cursor-pointer hover:border-separator transition-all duration-200"
      style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}
      whileHover={{ scale: 1.04, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
      whileTap={{ scale: 0.97 }}
    >
      <span className={`${M} text-[13px] font-semibold text-text`}>{number}</span>
      <span className={`${M} text-[13px] text-text-tertiary`}>{label}</span>
      <span className="text-separator text-[13px]">→</span>
    </motion.div>
  )
}

function Expandable({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border">
      <motion.button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-5 text-left cursor-pointer group"
        whileHover={{ x: 6 }}
        transition={{ duration: 0.15 }}
      >
        <span className={`${M} text-[15px] ${open ? 'text-text' : 'text-muted'} group-hover:text-text transition-colors duration-200`}>{label}</span>
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }} className="text-text-tertiary text-xl font-light">+</motion.span>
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
            <div className="pb-6 text-[15px] text-text-secondary leading-[1.7] max-w-2xl">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ pill, headline, desc, visual, features, alt }: {
  pill: [string, string]; headline: string; desc: string; visual?: ReactNode; features: { label: string; text: string }[]; alt?: boolean
}) {
  return (
    <section className={`py-36 md:py-52 ${alt ? 'bg-bg' : 'bg-card'}`}>
      <div className="max-w-[1200px] mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }} viewport={{ once: true }}>
          <h2 className="text-[clamp(2rem,5vw,3.75rem)] font-[600] tracking-[-0.035em] text-text leading-[1.06] max-w-3xl">{headline}</h2>
          <p className="mt-7 text-[17px] text-muted leading-[1.75] max-w-xl">{desc}</p>
        </motion.div>

        <motion.div className="mt-10" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} viewport={{ once: true }}>
          <SectionPill number={pill[0]} label={pill[1]} />
        </motion.div>

        {visual && (
          <motion.div className="mt-16" initial={{ opacity: 0, y: 70, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, delay: 0.2, ease }} viewport={{ once: true }}>
            {visual}
          </motion.div>
        )}

        <motion.div className="mt-16 border-t border-border" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }} viewport={{ once: true }}>
          {features.map(f => <Expandable key={f.label} label={f.label}>{f.text}</Expandable>)}
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   SECTION VISUALS — bigger, richer, more dramatic
   ═══════════════════════════════════════════════════════════════ */

function IngestViz() {
  const platforms = [
    { name: 'Reddit', letter: 'R', delay: 0 },
    { name: 'X (Twitter)', letter: 'X', delay: 0.14 },
    { name: 'News Wires', letter: 'N', delay: 0.28 },
    { name: 'Forums', letter: 'F', delay: 0.42 },
  ]
  return (
    <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 overflow-hidden" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 48px rgba(0,0,0,0.06)' }}>
      <div className="flex items-center justify-between mb-8">
        <span className={`${M} text-[11px] text-text-tertiary tracking-widest`}>LIVE INGESTION</span>
        <motion.div className="flex items-center gap-2" animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 2, repeat: Infinity }}>
          <span className="w-[8px] h-[8px] rounded-full bg-support" />
          <span className={`${M} text-[10px] text-support`}>Active</span>
        </motion.div>
      </div>

      <div className="space-y-3">
        {platforms.map(p => (
          <motion.div key={p.name} className="flex items-center gap-5 p-5 rounded-2xl bg-bg border border-border" initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: p.delay, ease }} viewport={{ once: true }}>
            <div className="w-11 h-11 rounded-xl bg-text flex items-center justify-center text-bg text-[12px] font-bold shrink-0">{p.letter}</div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-medium text-text">{p.name}</p>
              <p className={`${M} text-[11px] text-text-tertiary mt-0.5`}>Classifying signals...</p>
            </div>
            <div className="w-36 h-[6px] bg-border rounded-full overflow-hidden shrink-0">
              <motion.div className="h-full bg-text rounded-full" initial={{ width: '0%' }} whileInView={{ width: '100%' }} transition={{ duration: 2, delay: p.delay + 0.5, ease: 'easeOut' }} viewport={{ once: true }} />
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div className="mt-8 pt-6 border-t border-border flex items-center justify-between" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ delay: 1.4 }} viewport={{ once: true }}>
        <span className={`${M} text-[11px] text-text-tertiary tracking-wider`}>TOTAL SIGNALS CLASSIFIED</span>
        <Counter target={12847} className={`${M} text-[15px] font-semibold text-text tabular-nums`} />
      </motion.div>
    </div>
  )
}

function VelocityViz() {
  return (
    <div className="rounded-3xl border border-border bg-card p-8 sm:p-10" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 48px rgba(0,0,0,0.06)' }}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <span className={`${M} text-[11px] text-text-tertiary tracking-widest`}>SENTIMENT VELOCITY</span>
        <div className="flex gap-6">
          {[['var(--color-text)', 'Supportive'], ['var(--color-text-tertiary)', 'Critical'], ['var(--color-separator)', 'Neutral']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-2 text-[11px] text-text-tertiary">
              <span className="w-4 h-[2px] rounded-full inline-block" style={{ background: c }} />{l}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg viewBox="0 0 520 200" className="w-full" fill="none">
          {[0, 50, 100, 150, 200].map(y => <line key={y} x1="0" y1={y} x2="520" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
          {[0, 130, 260, 390, 520].map(x => <line key={x} x1={x} y1="0" x2={x} y2="200" stroke="var(--color-border)" strokeWidth="0.5" />)}
          <motion.path d="M0 150 C60 140,110 50,170 70 S270 18,350 42 S460 12,520 30" stroke="var(--color-text)" strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut' }} viewport={{ once: true }} />
          <motion.path d="M0 90 C80 98,140 120,210 108 S310 140,380 128 S480 148,520 122" stroke="var(--color-text-tertiary)" strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 0.35 }} viewport={{ once: true }} />
          <motion.path d="M0 118 C55 112,130 124,195 116 S295 120,360 112 S460 118,520 106" stroke="var(--color-separator)" strokeWidth="1.5" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2.5, ease: 'easeOut', delay: 0.7 }} viewport={{ once: true }} />
          <motion.circle cx="350" cy="42" r="5" fill="var(--color-text)" initial={{ scale: 0, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} transition={{ delay: 2.2, duration: 0.4 }} viewport={{ once: true }} />
          <motion.line x1="350" y1="42" x2="350" y2="200" stroke="var(--color-border)" strokeWidth="1" strokeDasharray="3 4" initial={{ opacity: 0 }} whileInView={{ opacity: 0.6 }} transition={{ delay: 2.4 }} viewport={{ once: true }} />
        </svg>

        <motion.div
          className="absolute top-[15%] right-[24%] rounded-xl bg-card border border-border px-4 py-3"
          style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ delay: 2.6, duration: 0.4 }}
          viewport={{ once: true }}
        >
          <p className={`${M} text-[9px] text-text-tertiary`}>SPIKE DETECTED</p>
          <p className="text-[14px] font-semibold text-text mt-0.5">4.2× baseline</p>
        </motion.div>
      </div>

      <div className="mt-8 pt-6 border-t border-border grid grid-cols-3 gap-6">
        {[
          { l: 'Velocity', v: '4.2×', s: 'above baseline', d: 0 },
          { l: 'Direction', v: '↑ Accelerating', s: 'last 2 hours', d: 0.12 },
          { l: 'Anomaly Score', v: 'High', s: 'vs historical pattern', d: 0.24 },
        ].map(x => (
          <motion.div key={x.l} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: x.d, ease }} viewport={{ once: true }}>
            <p className={`${M} text-[11px] text-text-tertiary mb-1.5`}>{x.l}</p>
            <p className="text-[20px] font-semibold text-text">{x.v}</p>
            <p className="text-[12px] text-text-tertiary mt-1">{x.s}</p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function AlertViz() {
  const alerts = [
    { topic: 'EU Trade Policy', type: 'Velocity Spike', sev: 'high', time: '2m ago' },
    { topic: 'Tech Earnings Outlook', type: 'Polarization Shift', sev: 'med', time: '8m ago' },
    { topic: 'Central Bank Statement', type: 'Pattern Match', sev: 'high', time: '14m ago' },
  ]
  return (
    <div className="rounded-3xl border border-border bg-card p-8 sm:p-10" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.03), 0 12px 48px rgba(0,0,0,0.06)' }}>
      <div className="flex items-center justify-between mb-8">
        <span className={`${M} text-[11px] text-text-tertiary tracking-widest`}>ANOMALY ALERTS</span>
        <motion.span className={`${M} text-[11px] font-medium text-oppose bg-oppose/10 px-3 py-1 rounded-full`} animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>3 active</motion.span>
      </div>
      <div className="space-y-3">
        {alerts.map((a, i) => (
          <motion.div
            key={a.topic}
            className="flex items-center gap-5 p-5 rounded-2xl border border-border hover:border-separator transition-all duration-200 cursor-pointer group"
            style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}
            initial={{ opacity: 0, x: -30, scale: 0.97 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            whileHover={{ boxShadow: '0 4px 16px rgba(0,0,0,0.05)', x: 4 }}
            transition={{ duration: 0.5, delay: i * 0.14, ease }}
            viewport={{ once: true }}
          >
            <motion.div className={`w-3 h-3 rounded-full shrink-0 ${a.sev === 'high' ? 'bg-oppose' : 'bg-[#f59e0b]'}`} animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }} />
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-medium text-text">{a.topic}</p>
              <p className={`${M} text-[11px] text-text-tertiary mt-0.5`}>{a.type}</p>
            </div>
            <span className={`${M} text-[11px] text-text-tertiary shrink-0`}>{a.time}</span>
            <span className="text-separator group-hover:text-text-tertiary transition-colors text-lg">→</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function ApiViz() {
  const lines: [string, string][] = [
    ['{', 'text-[#636363]'],
    ['  "topic": "ECB Rate Decision",', 'text-[#4ade80]'],
    ['  "velocity": 4.2,', 'text-[#60a5fa]'],
    ['  "direction": "accelerating",', 'text-[#fbbf24]'],
    ['  "anomaly": true,', 'text-[#f87171]'],
    ['  "signals_classified": 12847,', 'text-[#c084fc]'],
    ['  "platforms": ["reddit", "x", "news"],', 'text-[#4ade80]'],
    ['  "confidence": 0.94', 'text-[#60a5fa]'],
    ['}', 'text-[#636363]'],
  ]
  return (
    <div className="rounded-3xl bg-[#0a0a0a] border border-[#1e1e1e] p-8 sm:p-10 overflow-hidden" style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.15), 0 12px 48px rgba(0,0,0,0.1)' }}>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex gap-[8px]">
          <i className="w-3 h-3 rounded-full bg-[#333]" />
          <i className="w-3 h-3 rounded-full bg-[#333]" />
          <i className="w-3 h-3 rounded-full bg-[#333]" />
        </div>
        <span className="ml-3 font-[family-name:var(--font-geist-mono)] text-[11px] text-[#555]">GET api.saut.app/v1/velocity</span>
      </div>
      <div className="font-[family-name:var(--font-geist-mono)] text-[14px] leading-8">
        {lines.map(([text, color], i) => (
          <motion.div key={i} className={color} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: i * 0.08 }} viewport={{ once: true }}>{text}</motion.div>
        ))}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   BLOCKQUOTE
   ═══════════════════════════════════════════════════════════════ */

function Quote() {
  return (
    <section className="py-36 md:py-52 bg-card">
      <motion.div
        className="max-w-[900px] mx-auto px-6 text-center"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease }}
        viewport={{ once: true }}
      >
        <p className="text-[clamp(1.4rem,3vw,2.25rem)] font-[500] leading-[1.5] tracking-[-0.02em]">
          <span className="text-text-tertiary">&ldquo;62% negative&rdquo; is a number. </span>
          <span className="text-text">Negative sentiment accelerating at 4x the normal rate, concentrated in 3 geographies, matching a pattern that precedes sustained backlash within 48 hours</span>
          <span className="text-text-tertiary"> — that&apos;s intelligence.</span>
        </p>
      </motion.div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CTA
   ═══════════════════════════════════════════════════════════════ */

function CTA() {
  return (
    <section id="cta" className="py-40 md:py-56 bg-bg text-center">
      <div className="max-w-3xl mx-auto px-6">
        <motion.h2
          className="text-[clamp(2rem,5vw,4.5rem)] font-[600] tracking-[-0.04em] text-text leading-[1.08]"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
          viewport={{ once: true }}
        >
          Built for the future.{' '}
          <span className="text-text-tertiary">Available today.</span>
        </motion.h2>
        <motion.div
          className="mt-12 flex flex-col sm:flex-row gap-4 justify-center"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
        >
          <a href="mailto:enterprise@saut.app?subject=Enterprise Access" className="rounded-lg bg-text text-bg px-8 py-4 text-[15px] font-semibold hover:opacity-90 transition-opacity">
            Request Enterprise Access
          </a>
          <Link href="/" className="rounded-lg border border-border text-text-secondary px-8 py-4 text-[15px] font-medium hover:bg-card-hover hover:border-separator hover:text-text transition-all">
            Explore Live Polls
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   PAGE
   ═══════════════════════════════════════════════════════════════ */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-card text-text">
      <Nav />
      <Hero />
      <FigCards />

      <Section pill={['1.0', 'Ingest']} headline="Capture signals across platforms in real time" desc="Saut monitors Reddit, X, global news, and forums across regions and languages. It doesn't count mentions — it measures engagement acceleration." visual={<IngestViz />}
        features={[
          { label: '1.1 Multi-platform monitoring', text: 'Saut continuously monitors Reddit, X, global news wires, and forums. Posts are fetched in real time, not batched — you see what people are saying now, not what they said an hour ago.' },
          { label: '1.2 Stance classification', text: 'Every post is classified into support, opposition, or uncertainty relative to the specific topic. Not just sentiment polarity — directional stance on the actual question being debated.' },
          { label: '1.3 Geographic tagging', text: 'Voices are tagged by origin geography when available. The same event triggers different reactions in different regions — Saut surfaces the divergence.' },
        ]}
      />

      <Section pill={['2.0', 'Measure']} headline="Track the speed of public reaction" desc="Sentiment velocity — not snapshots but trajectories. How fast opinion is changing, in what direction, and whether the pattern is historically unusual." alt visual={<VelocityViz />}
        features={[
          { label: '2.1 Sentiment velocity curves', text: 'Time-series visualization showing how fast opinion is shifting — direction, acceleration, and deceleration rendered as a continuous signal, not periodic snapshots.' },
          { label: '2.2 Polarization indicators', text: 'Measures how divided opinion is, not just which side is winning. Increasing polarization on a topic is a fundamentally different signal than a consensus shift.' },
          { label: '2.3 Historical pattern matching', text: 'Every velocity reading is compared against historical baselines for similar event types. "Is this reaction speed normal?" becomes a quantifiable answer.' },
        ]}
      />

      <Quote />

      <Section pill={['3.0', 'Alert']} headline="Know when something breaks from the pattern" desc="Automatic anomaly detection when reaction patterns deviate from baselines. Early warning for reputational crises, policy backlash, and market-moving sentiment shifts." visual={<AlertViz />}
        features={[
          { label: '3.1 Anomaly detection', text: 'Statistical deviation detection compares current velocity against historical baselines. Alerts fire when patterns are genuinely unusual, not just when numbers move.' },
          { label: '3.2 Velocity thresholds', text: 'Set custom thresholds per topic, geography, or portfolio. Get notified when a specific signal crosses a velocity or polarization threshold you define.' },
          { label: '3.3 Real-time notifications', text: 'Alerts delivered via webhook, email, or Slack. Integrate directly into your existing monitoring infrastructure without switching tools.' },
        ]}
      />

      <Section pill={['4.0', 'Understand']} headline="Intelligence for every decision-maker" desc="Newsrooms, enterprises, governments, and financial institutions each face different versions of the same problem: opinion moves faster than their ability to measure it." alt
        features={[
          { label: '4.1 Newsroom intelligence', text: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate.' },
          { label: '4.2 Enterprise early warning', text: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating before it becomes a headline.' },
          { label: '4.3 Government confidence monitoring', text: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without slow-cycle surveys.' },
          { label: '4.4 Financial sentiment alpha', text: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment acceleration against prediction markets for early directional signals.' },
        ]}
      />

      <Section pill={['5.0', 'Integrate']} headline="Plug into your existing workflow" desc="API access, data exports, and enterprise integrations. Sentiment velocity as infrastructure, not just a product." visual={<ApiViz />}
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
