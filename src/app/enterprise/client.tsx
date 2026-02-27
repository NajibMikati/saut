'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

const EASE = [0.16, 1, 0.3, 1] as const

/* ═══════════════════════════════════════════════════════════
   NAV
   ═══════════════════════════════════════════════════════════ */

function Nav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(255,255,255,0.82)' : 'transparent',
        backdropFilter: scrolled ? 'blur(16px) saturate(180%)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(16px) saturate(180%)' : 'none',
        borderBottom: scrolled ? '1px solid #E5E7EB' : '1px solid transparent',
      }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="shrink-0">
          <Logo variant="full" />
        </Link>

        <nav className="hidden sm:flex items-center gap-8">
          {[
            { label: 'Product', href: '/' },
            { label: 'Enterprise', href: '/enterprise' },
            { label: 'About', href: '/about' },
          ].map((l) => (
            <Link key={l.label} href={l.href} className="text-[13px] font-medium text-gray-400 hover:text-gray-900 transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>

        <a
          href="#cta"
          className="rounded-xl bg-gray-900 px-5 py-2 text-[13px] font-medium text-white hover:bg-gray-800 transition-colors"
        >
          Request Access
        </a>
      </div>
    </header>
  )
}

/* ═══════════════════════════════════════════════════════════
   ANIMATED COUNTER
   ═══════════════════════════════════════════════════════════ */

function AnimatedCounter({
  target,
  duration = 2,
  suffix = '',
  className = '',
}: {
  target: number
  duration?: number
  suffix?: string
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!inView) return
    let start = 0
    const step = target / (duration * 60)
    const timer = setInterval(() => {
      start += step
      if (start >= target) {
        setCount(target)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, 1000 / 60)
    return () => clearInterval(timer)
  }, [inView, target, duration])

  return (
    <span ref={ref} className={className}>
      {count.toLocaleString()}
      {suffix}
    </span>
  )
}

/* ═══════════════════════════════════════════════════════════
   TEXT CYCLE
   ═══════════════════════════════════════════════════════════ */

const AUDIENCES = ['newsrooms', 'enterprises', 'governments', 'institutions']

function TextCycle() {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % AUDIENCES.length), 3000)
    return () => clearInterval(id)
  }, [])

  return (
    <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.12em', minWidth: 220, verticalAlign: 'baseline' }}>
      <AnimatePresence mode="wait">
        <motion.span
          key={AUDIENCES[idx]}
          className="absolute left-0 whitespace-nowrap text-gray-400"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -28 }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        >
          {AUDIENCES[idx]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/* ═══════════════════════════════════════════════════════════
   ANIMATED DASHBOARD (hero right side)
   ═══════════════════════════════════════════════════════════ */

function AnimatedDashboard() {
  const feedItems = [
    { color: 'bg-green-500', topic: 'EU Trade Policy', trend: 'Accelerating' },
    { color: 'bg-red-500', topic: 'Tech Earnings Outlook', trend: 'Decelerating' },
    { color: 'bg-green-500', topic: 'Climate Accord', trend: 'Steady climb' },
    { color: 'bg-amber-400', topic: 'Rate Decision', trend: 'Polarizing' },
  ]

  return (
    <motion.div
      className="rounded-2xl border border-gray-200 bg-white overflow-hidden"
      style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.06)', animation: 'dashboardPulse 4s ease-in-out infinite' }}
      initial={{ opacity: 0, x: 60, rotateY: -8 }}
      animate={{ opacity: 1, x: 0, rotateY: 0 }}
      transition={{ duration: 1, ease: EASE, delay: 0.3 }}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-3.5 border-b border-gray-100">
        <span className="text-[13px] font-semibold text-gray-900 tracking-tight">SAUT Enterprise</span>
        <div className="flex gap-4">
          {['Overview', 'Velocity', 'Alerts'].map((tab, i) => (
            <span key={tab} className={`text-xs font-medium ${i === 0 ? 'text-gray-900' : 'text-gray-300'}`}>{tab}</span>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Animated SVG chart */}
        <div className="relative">
          <svg viewBox="0 0 400 160" className="w-full h-auto">
            {[0, 40, 80, 120, 160].map((y) => (
              <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#F4F4F5" strokeWidth="1" />
            ))}
            <motion.path
              d="M0 120 C50 110, 80 40, 130 60 S200 20, 250 40 S330 15, 400 30"
              stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: 'easeOut', delay: 0.8 }}
            />
            <motion.path
              d="M0 80 C60 90, 100 110, 150 100 S220 130, 280 120 S350 140, 400 110"
              stroke="#A1A1AA" strokeWidth="2" fill="none" strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: 'easeOut', delay: 1.1 }}
            />
            <motion.path
              d="M0 100 C40 95, 90 105, 140 98 S210 102, 260 95 S340 100, 400 90"
              stroke="#E4E4E7" strokeWidth="1.5" fill="none" strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: 'easeOut', delay: 1.4 }}
            />
            <motion.circle
              cx="250" cy="40" r="4" fill="#18181B"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 2.3, duration: 0.3 }}
            />
          </svg>
          <div className="flex gap-4 mt-2 text-[10px] font-mono text-gray-300">
            <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-gray-900 inline-block" /> Supportive</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-gray-400 inline-block" /> Critical</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-gray-200 inline-block" /> Neutral</span>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Velocity', val: '4.2×' },
            { label: 'Signals', counter: true, target: 12847 },
            { label: 'Platforms', counter: true, target: 14 },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              className="rounded-xl bg-gray-50 border border-gray-100 p-3"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.8 + i * 0.15, ease: EASE }}
            >
              <div className="text-[10px] font-mono text-gray-400 mb-0.5">{s.label}</div>
              <div className="text-[15px] font-semibold text-gray-900 tabular-nums">
                {s.counter ? <AnimatedCounter target={s.target!} duration={1.5} /> : s.val}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Mini feed */}
        <div className="space-y-2">
          {feedItems.map((item, i) => (
            <motion.div
              key={item.topic}
              className="flex items-center gap-3 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 2.4 + i * 0.2, ease: EASE }}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${item.color}`} />
              <span className="text-xs font-medium text-gray-900 flex-1">{item.topic}</span>
              <span className="text-[10px] text-gray-400 font-mono">{item.trend}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
   HERO
   ═══════════════════════════════════════════════════════════ */

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center px-6">
      <div className="mx-auto max-w-6xl w-full grid md:grid-cols-2 gap-12 md:gap-16 items-center pt-24 pb-16 md:pt-0 md:pb-0">
        {/* Left */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <span className="font-mono text-sm text-gray-400 tracking-widest uppercase">
            Enterprise Intelligence
          </span>
          <h1 className="mt-5 text-4xl md:text-[3.25rem] lg:text-[3.75rem] font-bold tracking-tight text-gray-900 leading-[1.08]">
            The sentiment intelligence platform for <TextCycle />
          </h1>
          <p className="mt-6 text-lg text-gray-500 leading-relaxed max-w-md">
            Measure how fast the world is reacting — not just what it thinks.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a
              href="#cta"
              className="rounded-xl bg-gray-900 text-white px-7 py-3 text-sm font-medium hover:bg-gray-800 transition-colors"
            >
              Request Enterprise Access
            </a>
            <Link
              href="/"
              className="rounded-xl border border-gray-200 text-gray-700 px-7 py-3 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Explore Live Polls →
            </Link>
          </div>
        </motion.div>

        {/* Right */}
        <div className="perspective-[1200px]">
          <AnimatedDashboard />
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   VALUE CARDS (FIG 0.1 / 0.2 / 0.3)
   ═══════════════════════════════════════════════════════════ */

function ValueCards() {
  const cards = [
    { fig: 'FIG 0.1', title: 'Velocity over volume', desc: 'We measure how fast things are changing, not how big the pile is.' },
    { fig: 'FIG 0.2', title: 'Signal over noise', desc: 'Every feature makes the signal clearer, not louder.' },
    { fig: 'FIG 0.3', title: 'Neutral by design', desc: 'Infrastructure, not editorial. Every position represented fairly.' },
  ]

  return (
    <section className="py-28 md:py-36 bg-[#FAFAFA]">
      <div className="max-w-6xl mx-auto px-6">
        <motion.h2
          className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.1]"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          viewport={{ once: true }}
        >
          <span className="text-gray-900">A new category of intelligence infrastructure.</span>{' '}
          <span className="text-gray-400">Built for the speed at which the world now operates.</span>
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-5 mt-14">
          {cards.map((card, i) => (
            <motion.div
              key={card.fig}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: EASE }}
              viewport={{ once: true }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="rounded-2xl border border-gray-200 bg-white p-8 hover:border-gray-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-shadow cursor-pointer"
            >
              <span className="font-mono text-xs text-gray-400">{card.fig}</span>
              <h3 className="text-lg font-semibold text-gray-900 mt-4 mb-2">{card.title}</h3>
              <p className="text-[15px] text-gray-500 leading-relaxed">{card.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION PILL
   ═══════════════════════════════════════════════════════════ */

function SectionPill({ number, label }: { number: string; label: string }) {
  return (
    <motion.div
      className="inline-flex items-center gap-2.5 rounded-full border border-gray-200 bg-white px-5 py-2 text-sm font-mono text-gray-500 hover:border-gray-300 hover:bg-gray-50 transition-all cursor-pointer"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.98 }}
    >
      <span className="font-semibold text-gray-900">{number}</span>
      <span>{label}</span>
      <span className="text-gray-300">→</span>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
   EXPANDABLE SUB-FEATURE
   ═══════════════════════════════════════════════════════════ */

function ExpandableFeature({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-b border-gray-100 group">
      <motion.button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-5 text-left cursor-pointer"
        whileHover={{ x: 4 }}
        transition={{ duration: 0.2 }}
      >
        <span className="font-mono text-[15px] text-gray-600 group-hover:text-gray-900 transition-colors">
          {label}
        </span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-gray-400 text-xl font-light"
        >
          +
        </motion.span>
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] },
              opacity: { duration: 0.25 },
            }}
            style={{ overflow: 'hidden' }}
          >
            <div className="pb-6 text-gray-500 leading-relaxed text-[15px] max-w-2xl">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   NUMBERED SECTION WRAPPER
   ═══════════════════════════════════════════════════════════ */

function NumberedSection({
  number,
  tag,
  headline,
  description,
  visual,
  subFeatures,
  alt = false,
}: {
  number: string
  tag: string
  headline: string
  description: string
  visual?: ReactNode
  subFeatures: { label: string; content: string }[]
  alt?: boolean
}) {
  return (
    <section className={`py-32 md:py-44 ${alt ? 'bg-[#FAFAFA]' : 'bg-white'}`}>
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-[3.25rem] lg:text-6xl font-bold tracking-tight text-gray-900 leading-[1.05]">
            {headline}
          </h2>
          <p className="mt-6 text-lg text-gray-500 max-w-2xl leading-relaxed">{description}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          viewport={{ once: true }}
          className="mt-8"
        >
          <SectionPill number={number} label={tag} />
        </motion.div>

        {visual && (
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
            viewport={{ once: true }}
            className="mt-16"
          >
            {visual}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          viewport={{ once: true }}
          className="mt-12 border-t border-gray-100"
        >
          {subFeatures.map((f) => (
            <ExpandableFeature key={f.label} label={f.label}>
              {f.content}
            </ExpandableFeature>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   SECTION VISUALS
   ═══════════════════════════════════════════════════════════ */

function PlatformIngestionViz() {
  const platforms = [
    { name: 'Reddit', delay: 0 },
    { name: 'X', delay: 0.15 },
    { name: 'News', delay: 0.3 },
    { name: 'Forums', delay: 0.45 },
  ]

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between mb-8">
        <span className="font-mono text-xs text-gray-400">LIVE INGESTION</span>
        <motion.div
          className="w-2 h-2 rounded-full bg-green-500"
          animate={{ opacity: [1, 0.4, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </div>

      <div className="space-y-4">
        {platforms.map((p) => (
          <motion.div
            key={p.name}
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: p.delay, ease: EASE }}
            viewport={{ once: true }}
            className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100"
          >
            <div className="w-10 h-10 rounded-lg bg-gray-900 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {p.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900">{p.name}</div>
              <div className="text-xs text-gray-400 font-mono">Processing signals...</div>
            </div>
            <div className="w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden shrink-0">
              <motion.div
                className="h-full bg-gray-900 rounded-full"
                initial={{ width: '0%' }}
                whileInView={{ width: '100%' }}
                transition={{ duration: 1.5, delay: p.delay + 0.3, ease: 'easeOut' }}
                viewport={{ once: true }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="mt-8 pt-6 border-t border-gray-100 flex items-center justify-between"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 1 }}
        viewport={{ once: true }}
      >
        <span className="text-xs text-gray-400 font-mono">SIGNALS CLASSIFIED</span>
        <AnimatedCounter target={12847} className="font-mono text-sm font-semibold text-gray-900" />
      </motion.div>
    </div>
  )
}

function VelocityCurveViz() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <span className="font-mono text-xs text-gray-400">SENTIMENT VELOCITY</span>
        <div className="flex gap-4 text-xs font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-gray-900 inline-block" /> Supportive
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-gray-400 inline-block" /> Critical
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-gray-200 inline-block" /> Neutral
          </span>
        </div>
      </div>

      <svg viewBox="0 0 400 200" className="w-full h-auto">
        {[0, 50, 100, 150, 200].map((y) => (
          <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#F4F4F5" strokeWidth="1" />
        ))}
        <motion.path
          d="M0 140 C50 130, 80 60, 130 80 S200 30, 250 50 S330 20, 400 40"
          stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          transition={{ duration: 2, ease: 'easeOut' }}
          viewport={{ once: true }}
        />
        <motion.path
          d="M0 100 C60 110, 100 130, 150 120 S220 150, 280 140 S350 160, 400 130"
          stroke="#A1A1AA" strokeWidth="2" fill="none" strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          transition={{ duration: 2, ease: 'easeOut', delay: 0.3 }}
          viewport={{ once: true }}
        />
        <motion.path
          d="M0 120 C40 115, 90 125, 140 118 S210 122, 260 115 S340 120, 400 110"
          stroke="#E4E4E7" strokeWidth="1.5" fill="none" strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          transition={{ duration: 2, ease: 'easeOut', delay: 0.6 }}
          viewport={{ once: true }}
        />
        <motion.circle
          cx="250" cy="50" r="4" fill="#18181B"
          initial={{ opacity: 0, scale: 0 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.5, duration: 0.3 }}
          viewport={{ once: true }}
        />
      </svg>

      <div className="mt-6 pt-6 border-t border-gray-100 grid grid-cols-3 gap-4">
        {[
          { label: 'Velocity', value: '4.2×', sub: 'above baseline', delay: 0 },
          { label: 'Direction', value: '↑ Accelerating', sub: 'last 2 hours', delay: 0.1 },
          { label: 'Anomaly', value: 'High', sub: 'vs historical pattern', delay: 0.2 },
        ].map((s) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: s.delay, ease: EASE }}
            viewport={{ once: true }}
          >
            <div className="text-xs text-gray-400 font-mono mb-1">{s.label}</div>
            <div className="text-lg font-semibold text-gray-900">{s.value}</div>
            <div className="text-xs text-gray-400">{s.sub}</div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function AnomalyAlertViz() {
  const alerts = [
    { topic: 'EU Trade Policy', type: 'Velocity Spike', severity: 'high' as const, time: '2m ago' },
    { topic: 'Tech Earnings', type: 'Polarization Shift', severity: 'medium' as const, time: '8m ago' },
    { topic: 'Central Bank Statement', type: 'Pattern Match', severity: 'high' as const, time: '14m ago' },
  ]

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <span className="font-mono text-xs text-gray-400">ANOMALY ALERTS</span>
        <motion.div
          className="px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-xs font-mono font-medium"
          animate={{ opacity: [1, 0.6, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          3 active
        </motion.div>
      </div>

      <div className="space-y-3">
        {alerts.map((alert, i) => (
          <motion.div
            key={alert.topic}
            initial={{ opacity: 0, x: -20, scale: 0.98 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: i * 0.15, ease: EASE }}
            viewport={{ once: true }}
            className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all cursor-pointer group"
          >
            <motion.div
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${alert.severity === 'high' ? 'bg-red-500' : 'bg-amber-400'}`}
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }}
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 group-hover:text-black">{alert.topic}</div>
              <div className="text-xs text-gray-400 font-mono">{alert.type}</div>
            </div>
            <div className="text-xs text-gray-400 shrink-0">{alert.time}</div>
            <motion.span
              className="text-gray-300 group-hover:text-gray-500 transition-colors"
              whileHover={{ x: 2 }}
            >
              →
            </motion.span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function APIPreviewViz() {
  const lines = [
    { text: '{', delay: 0, color: 'text-gray-400' },
    { text: '  "event": "ECB Rate Decision",', delay: 0.1, color: 'text-green-400' },
    { text: '  "velocity": 4.2,', delay: 0.2, color: 'text-blue-400' },
    { text: '  "direction": "accelerating",', delay: 0.3, color: 'text-amber-400' },
    { text: '  "anomaly": true,', delay: 0.4, color: 'text-red-400' },
    { text: '  "signals_classified": 12847,', delay: 0.5, color: 'text-purple-400' },
    { text: '  "platforms": ["reddit", "x", "news"]', delay: 0.6, color: 'text-green-400' },
    { text: '}', delay: 0.7, color: 'text-gray-400' },
  ]

  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-950 p-6 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-gray-700" />
          <div className="w-3 h-3 rounded-full bg-gray-700" />
          <div className="w-3 h-3 rounded-full bg-gray-700" />
        </div>
        <span className="ml-3 font-mono text-xs text-gray-500">api.saut.app/v1/velocity</span>
      </div>

      <div className="font-mono text-sm leading-7">
        {lines.map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: line.delay }}
            viewport={{ once: true }}
            className={line.color}
          >
            {line.text}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   CTA
   ═══════════════════════════════════════════════════════════ */

function FinalCTA() {
  return (
    <section id="cta" className="py-32 md:py-44 bg-white text-center">
      <div className="max-w-3xl mx-auto px-6">
        <motion.h2
          className="text-4xl md:text-[3.25rem] lg:text-6xl font-bold tracking-tight text-gray-900 leading-[1.05]"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          viewport={{ once: true }}
        >
          Built for the speed at which the world now operates.
        </motion.h2>
        <motion.div
          className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          viewport={{ once: true }}
        >
          <a
            href="mailto:enterprise@saut.app?subject=Enterprise Access Request"
            className="rounded-xl bg-gray-900 text-white px-8 py-4 text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            Request Enterprise Access
          </a>
          <Link
            href="/"
            className="rounded-xl border border-gray-200 text-gray-700 px-8 py-4 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Explore Live Polls
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   PAGE
   ═══════════════════════════════════════════════════════════ */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <style jsx global>{`
        @keyframes dashboardPulse {
          0%, 100% { box-shadow: 0 4px 24px rgba(0,0,0,0.06); }
          50% { box-shadow: 0 8px 40px rgba(0,0,0,0.10); }
        }
      `}</style>

      <Nav />
      <Hero />
      <ValueCards />

      {/* 1.0 Ingest */}
      <NumberedSection
        number="1.0"
        tag="Ingest"
        headline="Capture signals across platforms in real time"
        description="Saut monitors Reddit, X, global news, and forums across regions and languages. It doesn't count mentions — it measures engagement acceleration."
        visual={<PlatformIngestionViz />}
        subFeatures={[
          { label: '1.1 Multi-platform monitoring', content: 'Saut continuously monitors Reddit, X, global news wires, and forums. Posts are fetched in real time, not batched — you see what people are saying now, not what they said an hour ago.' },
          { label: '1.2 Stance classification', content: 'Every post is classified by an AI layer into support, opposition, or uncertainty relative to the specific topic. Not just sentiment polarity — directional stance on the actual question being debated.' },
          { label: '1.3 Geographic tagging', content: 'Voices are tagged by origin geography when available. The same event triggers different reactions in different regions — Saut surfaces the divergence so you see the full picture.' },
        ]}
      />

      {/* 2.0 Measure */}
      <NumberedSection
        number="2.0"
        tag="Measure"
        headline="Track the speed of public reaction"
        description="Sentiment velocity — not snapshots but trajectories. How fast opinion is changing, in what direction, and whether the pattern is historically unusual."
        alt
        visual={<VelocityCurveViz />}
        subFeatures={[
          { label: '2.1 Sentiment velocity curves', content: 'Time-series visualization showing how fast opinion is shifting — direction, acceleration, and deceleration rendered as a continuous signal, not periodic snapshots.' },
          { label: '2.2 Polarization indicators', content: 'Measures how divided opinion is, not just which side is winning. Increasing polarization on a topic is a fundamentally different signal than a consensus shift.' },
          { label: '2.3 Historical pattern matching', content: 'Every velocity reading is compared against historical baselines for similar event types. "Is this reaction speed normal?" becomes a quantifiable answer.' },
        ]}
      />

      {/* 3.0 Alert */}
      <NumberedSection
        number="3.0"
        tag="Alert"
        headline="Know when something is unusual"
        description="Automatic anomaly detection when reaction patterns deviate from baselines. Early warning for reputational crises, policy backlash, and market-moving sentiment shifts."
        visual={<AnomalyAlertViz />}
        subFeatures={[
          { label: '3.1 Anomaly detection', content: 'Statistical deviation detection compares current sentiment velocity against historical baselines for similar event types. Alerts fire when patterns are genuinely unusual, not just when numbers move.' },
          { label: '3.2 Velocity thresholds', content: 'Set custom thresholds per topic, geography, or portfolio. Get notified when a specific sentiment signal crosses a velocity or polarization threshold you define.' },
          { label: '3.3 Real-time notifications', content: 'Alerts delivered via webhook, email, or Slack. Integrate directly into your existing monitoring infrastructure without switching tools.' },
        ]}
      />

      {/* 4.0 Understand */}
      <NumberedSection
        number="4.0"
        tag="Understand"
        headline="Intelligence for every decision-maker"
        description="Newsrooms, enterprises, governments, and financial institutions each face different versions of the same problem: opinion moves faster than their ability to measure it."
        alt
        subFeatures={[
          { label: '4.1 Newsroom intelligence', content: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate. Instruments for reading the room at speed.' },
          { label: '4.2 Enterprise early warning', content: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating faster than usual in specific markets before it becomes a headline.' },
          { label: '4.3 Government confidence monitoring', content: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without waiting for slow-cycle surveys.' },
          { label: '4.4 Financial sentiment alpha', content: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment acceleration against prediction markets for early directional signals.' },
        ]}
      />

      {/* 5.0 Integrate */}
      <NumberedSection
        number="5.0"
        tag="Integrate"
        headline="Plug into your existing workflow"
        description="API access, data exports, and enterprise integrations. Sentiment velocity as infrastructure, not just a product."
        visual={<APIPreviewViz />}
        subFeatures={[
          { label: '5.1 REST API', content: 'Programmatic access to polls, voices, sentiment data, and velocity metrics. Rate-limited by tier, authenticated via API key.' },
          { label: '5.2 Webhook alerts', content: 'Push real-time events to your infrastructure. New poll created, vote threshold crossed, anomaly detected — delivered as structured JSON to your endpoint.' },
          { label: '5.3 Data exports', content: 'Export poll data as CSV or generate reports with velocity charts, source breakdowns, and geographic context. Scheduled automated reports available on enterprise tier.' },
        ]}
      />

      <FinalCTA />
    </div>
  )
}
