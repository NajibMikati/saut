'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { SentimentViz } from '@/components/enterprise/SentimentViz'
import { Sparkline } from '@/components/enterprise/Sparkline'

const ease = [0.16, 1, 0.3, 1] as const

/* ─── 0. EVENT TICKER ────────────────────────────────────────── */

const TICKER_EVENTS = [
  { label: 'Fed Rate Decision', dir: '↑', pct: '+3.2%' },
  { label: 'EU AI Act Vote', dir: '↓', pct: '-1.8%' },
  { label: 'OPEC Supply Cut', dir: '↑', pct: '+5.1%' },
  { label: 'UK Election Polls', dir: '↓', pct: '-2.4%' },
  { label: 'Apple Earnings', dir: '↑', pct: '+1.9%' },
  { label: 'Gaza Ceasefire', dir: '↑', pct: '+4.7%' },
  { label: 'India GDP Release', dir: '↑', pct: '+2.1%' },
  { label: 'Tesla Recall', dir: '↓', pct: '-3.5%' },
  { label: 'NATO Summit', dir: '↓', pct: '-0.9%' },
  { label: 'Brazil Rate Hike', dir: '↑', pct: '+1.4%' },
]

function EventTicker() {
  const items = [...TICKER_EVENTS, ...TICKER_EVENTS]
  return (
    <div className="relative w-full overflow-hidden border-b border-white/5" style={{ height: 36 }}>
      <div className="flex items-center gap-8 animate-marquee whitespace-nowrap" style={{ animationDuration: '40s' }}>
        {items.map((e, i) => (
          <span key={i} className="inline-flex items-center gap-2 text-[11px] tracking-wide font-mono">
            <span className="text-white/40">{e.label}</span>
            <span className={e.dir === '↑' ? 'text-green-500/70' : 'text-red-400/70'}>
              {e.dir} {e.pct}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ─── 1. HERO ────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="relative min-h-[100vh] flex flex-col justify-center overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute inset-0 opacity-30">
          <SentimentViz />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/60 via-transparent to-[#09090B]" />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease }}
          className="text-[13px] font-mono tracking-[0.2em] uppercase text-white/40 mb-6"
        >
          Enterprise Intelligence Platform
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease }}
          className="text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-[1.05] tracking-tight text-white"
        >
          Sentiment Velocity
          <br />
          Intelligence
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5, ease }}
          className="mt-6 text-[clamp(1rem,2vw,1.25rem)] leading-relaxed text-white/50 max-w-2xl mx-auto"
        >
          Know how fast the world is reacting — before anyone else.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7, ease }}
          className="mt-10 flex items-center justify-center gap-4 flex-wrap"
        >
          <a
            href="#cta"
            className="group relative inline-flex items-center gap-2 px-7 py-3.5 bg-white text-black text-sm font-medium rounded-lg overflow-hidden transition-transform hover:scale-[1.02]"
          >
            <span className="relative z-10">Request Enterprise Access</span>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
          </a>
          <a
            href="#showcase"
            className="inline-flex items-center gap-2 px-7 py-3.5 border border-white/20 text-white/80 text-sm font-medium rounded-lg transition-all hover:border-white/40 hover:text-white"
          >
            See It Live
            <span className="text-xs">→</span>
          </a>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="w-5 h-8 rounded-full border border-white/20 flex items-start justify-center p-1.5">
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-1 h-1 rounded-full bg-white/50"
          />
        </div>
      </motion.div>
    </section>
  )
}

/* ─── 2. LOGO MARQUEE ────────────────────────────────────────── */

const LOGOS = [
  'Global Newsroom', 'Sovereign Fund', 'Central Bank', 'Fortune 100',
  'Government Agency', 'Hedge Fund', 'Media Conglomerate', 'Policy Institute',
  'Intelligence Agency', 'Research Lab',
]

function LogoMarquee() {
  const doubled = [...LOGOS, ...LOGOS]
  return (
    <Section>
      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="text-center text-[13px] tracking-wide text-white/30 mb-10"
      >
        Trusted by institutions that move at the speed of information
      </motion.p>
      <div className="relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#09090B] to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#09090B] to-transparent z-10" />
        <div className="flex items-center gap-16 animate-marquee whitespace-nowrap" style={{ animationDuration: '35s' }}>
          {doubled.map((name, i) => (
            <span key={i} className="text-sm font-medium tracking-wider text-white/15 uppercase hover:text-white/30 transition-colors">
              {name}
            </span>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* ─── 3. PROBLEM ─────────────────────────────────────────────── */

function AnimatedCounter({ target, suffix, fast }: { target: string; suffix?: string; fast?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e?.isIntersecting) setVisible(true) }, { threshold: 0.5 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <span ref={ref} className="inline-block tabular-nums">
      <motion.span
        initial={{ opacity: 0 }}
        animate={visible ? { opacity: 1 } : {}}
        transition={{ duration: fast ? 0.3 : 0.8 }}
      >
        {target}
      </motion.span>
      {suffix && <span className="text-white/40">{suffix}</span>}
    </span>
  )
}

function ProblemSection() {
  return (
    <Section>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div className="space-y-6">
          <SectionLabel>The Problem</SectionLabel>
          <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-semibold leading-tight text-white">
            Static Polls.<br />Stale Data.<br />Missed Windows.
          </h2>
          <p className="text-base leading-relaxed text-white/50 max-w-lg">
            Traditional sentiment analysis tells you what people thought last week.
            Markets, crises, and elections don&apos;t wait for weekly reports.
            Saut captures the speed of reaction — not just the direction.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <FadeIn delay={0.1}>
            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 text-center">
              <div className="text-[clamp(2rem,5vw,3.5rem)] font-semibold text-white/20 font-mono">
                <AnimatedCounter target="72" suffix="h" />
              </div>
              <p className="mt-2 text-xs text-white/30 uppercase tracking-wider">Traditional polls</p>
            </div>
          </FadeIn>
          <FadeIn delay={0.2}>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
              <div className="text-[clamp(2rem,5vw,3.5rem)] font-semibold text-white font-mono">
                <AnimatedCounter target="<4" suffix="m" fast />
              </div>
              <p className="mt-2 text-xs text-white/50 uppercase tracking-wider">Saut velocity</p>
            </div>
          </FadeIn>
        </div>
      </div>
    </Section>
  )
}

/* ─── 4. PRODUCT SHOWCASE ────────────────────────────────────── */

const MOCK_VOICES = [
  { stance: 'Bullish', text: 'Rate cuts will fuel a massive rally in Q4', platform: 'X' },
  { stance: 'Bearish', text: 'Inflation is sticky — cuts would be premature', platform: 'Reddit' },
  { stance: 'Neutral', text: 'Depends on next CPI print, too early to call', platform: 'Forum' },
  { stance: 'Bullish', text: 'Bond market is already pricing in 3 cuts this year', platform: 'X' },
]

function ProductShowcase() {
  const [votes, setVotes] = useState({ yes: 47, no: 31, unsure: 22 })
  const [visibleVoices, setVisibleVoices] = useState(2)
  const [anomaly, setAnomaly] = useState(false)

  useEffect(() => {
    const i1 = setInterval(() => {
      setVotes((v) => {
        const r = Math.random()
        if (r < 0.5) return { ...v, yes: Math.min(65, v.yes + 1), no: Math.max(20, v.no - (Math.random() > 0.5 ? 1 : 0)), unsure: Math.max(10, v.unsure - (Math.random() > 0.5 ? 1 : 0)) }
        if (r < 0.8) return { ...v, no: Math.min(45, v.no + 1), yes: Math.max(30, v.yes - (Math.random() > 0.5 ? 1 : 0)) }
        return v
      })
    }, 3000)

    const i2 = setInterval(() => {
      setVisibleVoices((v) => v < MOCK_VOICES.length ? v + 1 : 1)
    }, 4000)

    const i3 = setInterval(() => setAnomaly((a) => !a), 6000)

    return () => { clearInterval(i1); clearInterval(i2); clearInterval(i3) }
  }, [])

  const total = votes.yes + votes.no + votes.unsure

  return (
    <Section id="showcase">
      <div className="text-center mb-12">
        <SectionLabel>Product</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-semibold text-white mt-4">
          See Sentiment Move
        </h2>
      </div>

      <FadeIn>
        <div className="relative mx-auto max-w-4xl rounded-2xl border border-white/10 bg-[#0D0D0F] p-6 sm:p-8 overflow-hidden" style={{ boxShadow: '0 0 80px rgba(255,255,255,0.03)' }}>
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-xs text-white/30 font-mono uppercase tracking-wider">Live Sentiment</p>
              <h3 className="text-lg font-semibold text-white mt-1">Will the Fed cut rates in Q3?</h3>
            </div>
            <div className="flex items-center gap-3">
              {anomaly && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/20"
                >
                  <span className="text-[11px] font-mono text-red-400 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                    VELOCITY ANOMALY
                  </span>
                </motion.div>
              )}
              <span className="text-[11px] font-mono text-white/30">2.3× baseline</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Vote bars */}
            <div className="lg:col-span-2 space-y-4">
              {/* Velocity chart placeholder */}
              <div className="h-[180px] rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-center overflow-hidden relative">
                <SentimentViz className="opacity-60" />
                <div className="absolute inset-0 flex items-end justify-around px-8 pb-4 gap-4">
                  {['Yes — Cut', 'No — Hold', 'Unsure'].map((label, i) => (
                    <div key={label} className="text-center">
                      <div className="text-[10px] text-white/30 font-mono mb-1">{label}</div>
                      <motion.div
                        className="w-16 rounded-t bg-white/10 mx-auto"
                        animate={{ height: [i === 0 ? 60 : i === 1 ? 40 : 25, i === 0 ? 70 : i === 1 ? 35 : 28] }}
                        transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Progress bars */}
              <div className="space-y-3">
                {[
                  { label: 'Yes — Cut rates', pct: Math.round((votes.yes / total) * 100), color: 'bg-green-500/60' },
                  { label: 'No — Hold steady', pct: Math.round((votes.no / total) * 100), color: 'bg-red-400/60' },
                  { label: 'Unsure', pct: Math.round((votes.unsure / total) * 100), color: 'bg-white/20' },
                ].map((opt) => (
                  <div key={opt.label} className="flex items-center gap-3">
                    <span className="text-xs text-white/50 w-28 shrink-0">{opt.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${opt.color}`}
                        animate={{ width: `${opt.pct}%` }}
                        transition={{ duration: 1, ease }}
                      />
                    </div>
                    <span className="text-xs font-mono text-white/60 w-10 text-right">{opt.pct}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Social feed */}
            <div className="space-y-3">
              <p className="text-[10px] font-mono uppercase tracking-wider text-white/30 mb-3">Classified Voices</p>
              <AnimatePresence mode="popLayout">
                {MOCK_VOICES.slice(0, visibleVoices).map((v, i) => (
                  <motion.div
                    key={`${v.text}-${i}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4, ease }}
                    className="p-3 rounded-lg bg-white/[0.03] border border-white/5"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        v.stance === 'Bullish' ? 'bg-green-500/10 text-green-400' :
                        v.stance === 'Bearish' ? 'bg-red-500/10 text-red-400' :
                        'bg-white/5 text-white/40'
                      }`}>
                        {v.stance}
                      </span>
                      <span className="text-[9px] text-white/20 font-mono">{v.platform}</span>
                    </div>
                    <p className="text-[11px] text-white/50 leading-relaxed">{v.text}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </FadeIn>
    </Section>
  )
}

/* ─── 5. USE CASE TABS ───────────────────────────────────────── */

const USE_CASES = [
  {
    id: 'newsrooms',
    label: 'Newsrooms',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
        <path d="M18 14h-8M15 18h-5M10 6h8v4h-8z" />
      </svg>
    ),
    headline: 'Read the room before you publish',
    body: 'See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate. Give your editors instruments for reading the room at speed.',
  },
  {
    id: 'enterprise',
    label: 'Enterprises',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    headline: 'Detect reputational risk before it trends',
    body: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating faster than usual in specific markets.',
  },
  {
    id: 'government',
    label: 'Government & Policy',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
    headline: 'Monitor public confidence in real time',
    body: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without waiting for slow-cycle surveys.',
  },
  {
    id: 'finance',
    label: 'Financial Institutions',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
      </svg>
    ),
    headline: 'Sentiment alpha, delivered in real time',
    body: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment against prediction markets for alpha generation.',
  },
]

function UseCaseTabs() {
  const [active, setActive] = useState(0)
  const current = USE_CASES[active]!

  return (
    <Section>
      <div className="text-center mb-12">
        <SectionLabel>Use Cases</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-semibold text-white mt-4">
          Built for Speed-Critical Decisions
        </h2>
      </div>

      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-center gap-1 mb-10 flex-wrap">
          {USE_CASES.map((uc, i) => (
            <button
              key={uc.id}
              onClick={() => setActive(i)}
              className={`relative px-5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                active === i ? 'text-white' : 'text-white/40 hover:text-white/60'
              }`}
            >
              {active === i && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-white/[0.06] border border-white/10 rounded-lg"
                  transition={{ duration: 0.3, ease }}
                />
              )}
              <span className="relative z-10">{uc.label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease }}
            className="rounded-2xl border border-white/5 bg-white/[0.02] p-8 sm:p-10"
          >
            <div className="flex items-start gap-5">
              <div className="p-3 rounded-xl bg-white/5 text-white/60 shrink-0">
                {current.icon}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">{current.headline}</h3>
                <p className="mt-3 text-base leading-relaxed text-white/50">{current.body}</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Section>
  )
}

/* ─── 6. VELOCITY CONCEPT ────────────────────────────────────── */

function VelocityConcept() {
  return (
    <Section>
      <div className="text-center mb-12">
        <SectionLabel>Core Concept</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-semibold text-white mt-4">
          Velocity Over Volume
        </h2>
      </div>

      <FadeIn>
        <div className="mx-auto max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-12">
            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-8 text-center">
              <div className="w-24 h-24 mx-auto mb-4 rounded-full border border-white/10 flex items-center justify-center">
                <svg width="40" height="40" viewBox="0 0 40 40" className="text-white/20">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M20 4 A16 16 0 0 1 36 20" fill="currentColor" opacity="0.3" />
                  <path d="M20 4 A16 16 0 0 0 8 30" fill="currentColor" opacity="0.15" />
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-white/30 mb-2">Traditional Sentiment</p>
              <p className="text-2xl font-semibold text-white/20 font-mono">62% negative</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center" style={{ boxShadow: '0 0 60px rgba(255,255,255,0.02)' }}>
              <div className="w-24 h-24 mx-auto mb-4 rounded-full border border-white/20 flex items-center justify-center overflow-hidden relative">
                <SentimentViz className="opacity-70" />
              </div>
              <p className="text-xs uppercase tracking-wider text-white/50 mb-2">Sentiment Velocity</p>
              <p className="text-2xl font-semibold text-white font-mono">4× acceleration</p>
            </div>
          </div>

          <blockquote className="text-center">
            <p className="text-[clamp(1rem,2.5vw,1.5rem)] leading-relaxed text-white/40">
              62% negative is a number.
              <br />
              Negative sentiment accelerating at{' '}
              <span className="text-white font-medium">4× the normal rate</span>,
              <br />
              concentrated in{' '}
              <span className="text-white font-medium">3 geographies</span>,
              <br />
              matching a pattern that precedes sustained backlash within{' '}
              <span className="text-white font-medium">48 hours</span>
              <br />
              — that&apos;s intelligence.
            </p>
          </blockquote>
        </div>
      </FadeIn>
    </Section>
  )
}

/* ─── 7. FEATURES GRID ───────────────────────────────────────── */

const FEATURES = [
  { title: 'Dual-Layer Signal Architecture', desc: 'Passive extraction and structured reaction layers working in concert to separate noise from signal.' },
  { title: 'Sentiment Velocity Curves', desc: 'Time-series analysis showing momentum shifts in real time — not snapshots, but trajectories.' },
  { title: 'Anomaly Detection', desc: 'Automatic alerts when reaction patterns deviate from historical baselines for similar event types.' },
  { title: 'Multi-Platform Ingestion', desc: 'Reddit, X, news sources, forums — every post classified by stance, relevance, and platform.' },
  { title: 'Geographic Context', desc: 'The same event generates different reactions in different places. See the divergence.' },
  { title: 'Prediction Market Benchmarking', desc: 'Surface divergences between crowd opinion and market-implied probabilities.' },
]

function FeaturesGrid() {
  return (
    <Section>
      <div className="text-center mb-12">
        <SectionLabel>Capabilities</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-semibold text-white mt-4">
          Intelligence Infrastructure
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURES.map((f, i) => (
          <FadeIn key={f.title} delay={i * 0.08}>
            <div className="group relative rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1"
              style={{
                background: 'linear-gradient(#0D0D0F, #0D0D0F) padding-box, linear-gradient(135deg, rgba(255,255,255,0.08), transparent, rgba(255,255,255,0.05)) border-box',
                border: '1px solid transparent',
              }}
            >
              <h3 className="text-sm font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-[13px] leading-relaxed text-white/40">{f.desc}</p>
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  )
}

/* ─── 8. LIVE DATA STRIP ─────────────────────────────────────── */

const LIVE_EVENTS = [
  { name: 'Fed Rate Decision', dir: '↑', pct: '+3.2%', velocity: '2.3×', data: [30, 35, 33, 40, 45, 42, 50, 55, 53, 60] },
  { name: 'Apple Earnings Q2', dir: '↓', pct: '-1.4%', velocity: '1.8×', data: [60, 58, 55, 50, 48, 52, 45, 43, 40, 38] },
  { name: 'Gaza Ceasefire Talks', dir: '↑', pct: '+4.7%', velocity: '3.1×', data: [20, 25, 30, 28, 35, 40, 50, 55, 60, 65] },
  { name: 'UK Election Polls', dir: '↓', pct: '-2.1%', velocity: '1.5×', data: [50, 48, 45, 42, 40, 38, 35, 33, 30, 28] },
  { name: 'OPEC Output Cut', dir: '↑', pct: '+5.1%', velocity: '4.2×', data: [25, 30, 35, 45, 50, 48, 55, 60, 65, 70] },
]

function LiveDataStrip() {
  const doubled = [...LIVE_EVENTS, ...LIVE_EVENTS]
  return (
    <Section noPadding>
      <div className="py-16 border-y border-white/5">
        <p className="text-center text-[13px] tracking-wide text-white/30 mb-8">Live Sentiment Feed</p>
        <div className="relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#09090B] to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#09090B] to-transparent z-10" />
          <div className="flex items-center gap-4 animate-marquee-slow whitespace-nowrap">
            {doubled.map((e, i) => (
              <div key={i} className="inline-flex flex-col gap-2 px-5 py-4 rounded-xl border border-white/5 bg-white/[0.02] min-w-[200px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-white/70">{e.name}</span>
                  <span className={`text-[10px] font-mono ${e.dir === '↑' ? 'text-green-400/70' : 'text-red-400/70'}`}>
                    {e.dir} {e.pct}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <Sparkline data={e.data} width={100} height={24} color={e.dir === '↑' ? '#4ade80' : '#f87171'} />
                  <span className="text-[10px] font-mono text-white/30">{e.velocity} baseline</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  )
}

/* ─── 9. CTA ─────────────────────────────────────────────────── */

function CTASection() {
  return (
    <section id="cta" className="relative py-32 px-6">
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 60%)' }}
      />
      <FadeIn>
        <div className="relative z-10 text-center max-w-2xl mx-auto">
          <h2 className="text-[clamp(1.5rem,4vw,2.5rem)] font-semibold leading-tight text-white">
            The gap between when the world reacts and when you know is measured in hours.
            <br />
            <span className="text-white/50">We close it to minutes.</span>
          </h2>
          <div className="mt-10 flex items-center justify-center gap-4 flex-wrap">
            <a
              href="mailto:enterprise@saut.app?subject=Enterprise Access Request"
              className="group relative inline-flex items-center gap-2 px-8 py-4 bg-white text-black text-sm font-medium rounded-lg overflow-hidden transition-transform hover:scale-[1.02]"
            >
              <span className="relative z-10">Request Enterprise Access</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-7 py-4 border border-white/20 text-white/70 text-sm font-medium rounded-lg transition-all hover:border-white/40 hover:text-white"
            >
              Explore Live Polls
              <span className="text-xs">→</span>
            </Link>
          </div>
        </div>
      </FadeIn>
    </section>
  )
}

/* ─── SHARED HELPERS ─────────────────────────────────────────── */

function Section({ children, id, noPadding }: { children: React.ReactNode; id?: string; noPadding?: boolean }) {
  return (
    <section id={id} className={noPadding ? '' : 'py-24 sm:py-32 px-6'}>
      <div className="mx-auto max-w-6xl">
        {children}
      </div>
    </section>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease }}
      className="text-[11px] font-mono tracking-[0.2em] uppercase text-white/30"
    >
      {children}
    </motion.p>
  )
}

function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/* ─── MAIN PAGE ──────────────────────────────────────────────── */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#09090B', color: '#FAFAFA' }}>
      <style jsx global>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
        .animate-marquee-slow {
          animation: marquee 50s linear infinite;
        }
      `}</style>
      <EventTicker />
      <Hero />
      <LogoMarquee />
      <ProblemSection />
      <ProductShowcase />
      <UseCaseTabs />
      <VelocityConcept />
      <FeaturesGrid />
      <LiveDataStrip />
      <CTASection />
    </div>
  )
}
