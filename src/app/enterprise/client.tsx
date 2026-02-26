'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { SentimentViz } from '@/components/enterprise/SentimentViz'
import { Sparkline } from '@/components/enterprise/Sparkline'

const ease = [0.16, 1, 0.3, 1] as const

/* ─────────────────────────── STYLES ──────────────────────────── */

const bg = '#FAFAFA'
const bgAlt = '#F4F4F5'
const cardBg = '#FFFFFF'
const textPrimary = '#09090B'
const textSecondary = '#52525B'
const textMuted = '#A1A1AA'
const border = '#E4E4E7'
const borderHover = '#D4D4D8'

/* ─────────────────────── 0. EVENT TICKER ─────────────────────── */

const TICKER_ITEMS = [
  { label: 'Politics', dir: '↑' },
  { label: 'Economics', dir: '↓' },
  { label: 'Tech', dir: '↑' },
  { label: 'Climate', dir: '↑' },
  { label: 'Companies', dir: '↓' },
  { label: 'Sports', dir: '↑' },
  { label: 'Culture', dir: '↓' },
  { label: 'Geopolitics', dir: '↑' },
  { label: 'Markets', dir: '↑' },
  { label: 'Energy', dir: '↓' },
]

function EventTicker() {
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS]
  return (
    <div className="w-full overflow-hidden" style={{ borderBottom: `1px solid ${border}`, height: 38, background: cardBg }}>
      <div className="flex items-center gap-10 h-full animate-marquee whitespace-nowrap" style={{ animationDuration: '35s' }}>
        {items.map((e, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 text-[11px] tracking-wider font-mono" style={{ color: textMuted }}>
            <span>{e.label}</span>
            <span style={{ color: e.dir === '↑' ? '#22C55E' : '#EF4444' }}>{e.dir}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────── 1. HERO ─────────────────────────── */

function Hero() {
  return (
    <section className="relative min-h-[90vh] flex flex-col justify-center overflow-hidden" style={{ background: bg }}>
      <div className="absolute inset-0 pointer-events-none">
        <SentimentViz className="opacity-40" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, ${bg}dd, transparent 30%, transparent 70%, ${bg})` }} />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease }}
          className="text-[12px] font-mono tracking-[0.2em] uppercase mb-6"
          style={{ color: textMuted }}
        >
          Enterprise Intelligence Platform
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease }}
          className="text-[clamp(2.5rem,7vw,5rem)] font-semibold leading-[1.08] tracking-tight"
          style={{ color: textPrimary }}
        >
          Sentiment Velocity
          <br />
          Intelligence
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5, ease }}
          className="mt-6 text-[clamp(1rem,2vw,1.2rem)] leading-relaxed max-w-xl mx-auto"
          style={{ color: textSecondary }}
        >
          Know how fast the world is reacting — before anyone else.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7, ease }}
          className="mt-10 flex items-center justify-center gap-4 flex-wrap"
        >
          <a href="#cta" className="ent-btn-primary">Request Enterprise Access</a>
          <a href="#showcase" className="ent-btn-secondary">
            See It Live <span className="ml-1 text-xs">→</span>
          </a>
        </motion.div>
      </div>
    </section>
  )
}

/* ────────────────────── 2. LOGO MARQUEE ──────────────────────── */

const LOGOS = [
  'Global Newsroom', 'Sovereign Fund', 'Central Bank', 'Fortune 100',
  'Government Agency', 'Hedge Fund', 'Media Conglomerate', 'Policy Institute',
]

function LogoMarquee() {
  const doubled = [...LOGOS, ...LOGOS]
  return (
    <Section>
      <p className="text-center text-[13px] tracking-wide mb-10" style={{ color: textMuted }}>
        Trusted by institutions that move at the speed of information
      </p>
      <div className="relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-20 z-10" style={{ background: `linear-gradient(to right, ${bg}, transparent)` }} />
        <div className="absolute right-0 top-0 bottom-0 w-20 z-10" style={{ background: `linear-gradient(to left, ${bg}, transparent)` }} />
        <div className="flex items-center gap-16 animate-marquee whitespace-nowrap" style={{ animationDuration: '30s' }}>
          {doubled.map((name, i) => (
            <span
              key={i}
              className="text-sm font-medium tracking-wider uppercase transition-colors duration-300"
              style={{ color: '#D4D4D8' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = textPrimary }}
              onMouseLeave={(e) => { e.currentTarget.style.color = '#D4D4D8' }}
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* ─────────────────────── 3. PROBLEM ──────────────────────────── */

function ProblemSection() {
  return (
    <Section alt>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div className="space-y-5">
          <SectionLabel>The Problem</SectionLabel>
          <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight" style={{ color: textPrimary }}>
            Static Polls. Stale Data.
            <br />Missed Windows.
          </h2>
          <p className="text-base leading-relaxed max-w-lg" style={{ color: textSecondary }}>
            Traditional sentiment analysis tells you what people thought last week.
            Markets, crises, and elections don&apos;t wait for weekly reports.
            Saut captures the speed of reaction — not just the direction.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <FadeIn delay={0.1}>
            <div className="ent-card p-6 text-center">
              <div className="text-[clamp(2rem,5vw,3rem)] font-semibold font-mono" style={{ color: '#D4D4D8' }}>
                72<span className="text-lg">h</span>
              </div>
              <p className="mt-2 text-[11px] uppercase tracking-wider" style={{ color: textMuted }}>Traditional polls</p>
            </div>
          </FadeIn>
          <FadeIn delay={0.2}>
            <div className="ent-card p-6 text-center" style={{ borderColor: borderHover }}>
              <div className="text-[clamp(2rem,5vw,3rem)] font-semibold font-mono" style={{ color: textPrimary }}>
                &lt;4<span className="text-lg">m</span>
              </div>
              <p className="mt-2 text-[11px] uppercase tracking-wider" style={{ color: textSecondary }}>Saut velocity</p>
            </div>
          </FadeIn>
        </div>
      </div>
    </Section>
  )
}

/* ──────────────────── 4. PRODUCT SHOWCASE ────────────────────── */

const ANNOTATIONS = [
  { label: 'Live vote distribution', top: '18%', left: '5%' },
  { label: 'Sentiment velocity curves', top: '45%', right: '4%' },
  { label: 'Classified social discourse', top: '72%', left: '8%' },
  { label: 'Multi-platform ingestion', top: '30%', right: '6%' },
]

function ProductShowcase() {
  return (
    <Section id="showcase">
      <div className="text-center mb-12">
        <SectionLabel>Product</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-semibold mt-4" style={{ color: textPrimary }}>
          See Sentiment Move
        </h2>
      </div>

      <FadeIn>
        <div className="relative mx-auto max-w-5xl">
          {/* Browser chrome frame */}
          <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${border}`, boxShadow: '0 8px 40px rgba(0,0,0,0.06), 0 2px 12px rgba(0,0,0,0.04)' }}>
            {/* Title bar */}
            <div className="flex items-center gap-2 px-4 py-2.5" style={{ background: '#F9FAFB', borderBottom: `1px solid ${border}` }}>
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#E4E4E7' }} />
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#E4E4E7' }} />
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#E4E4E7' }} />
              </div>
              <div className="flex-1 mx-8">
                <div className="mx-auto max-w-xs rounded-md px-3 py-1 text-[11px] font-mono text-center" style={{ background: '#F4F4F5', color: textMuted }}>
                  saut-byfm.vercel.app
                </div>
              </div>
            </div>
            {/* Iframe of real product */}
            <div className="relative" style={{ paddingBottom: '56%' }}>
              <iframe
                src="https://saut-byfm.vercel.app/"
                className="absolute inset-0 w-full h-full"
                style={{ border: 'none', pointerEvents: 'none' }}
                title="SAUT Live Product"
                loading="lazy"
              />
            </div>
          </div>

          {/* Floating annotations */}
          {ANNOTATIONS.map((a, i) => (
            <motion.div
              key={a.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 + i * 0.15, ease }}
              className="absolute hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium"
              style={{
                top: a.top,
                left: 'left' in a ? a.left : undefined,
                right: 'right' in a ? a.right : undefined,
                background: cardBg,
                border: `1px solid ${border}`,
                color: textSecondary,
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              {a.label}
            </motion.div>
          ))}
        </div>
      </FadeIn>
    </Section>
  )
}

/* ─────────────────── 5. USE CASE TABS ────────────────────────── */

const USE_CASES = [
  {
    id: 'newsrooms', label: 'Newsrooms',
    icon: <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2M18 14h-8M15 18h-5M10 6h8v4h-8z" />,
    headline: 'Read the room before you publish',
    body: 'See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate. Give your editors instruments for reading the room at speed.',
  },
  {
    id: 'enterprise', label: 'Enterprises',
    icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    headline: 'Detect reputational risk before it trends',
    body: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating faster than usual in specific markets.',
  },
  {
    id: 'government', label: 'Government',
    icon: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
    headline: 'Monitor public confidence in real time',
    body: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without waiting for slow-cycle surveys.',
  },
  {
    id: 'finance', label: 'Finance',
    icon: <><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></>,
    headline: 'Sentiment alpha, delivered in real time',
    body: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment against prediction markets for alpha generation.',
  },
]

function UseCaseTabs() {
  const [active, setActive] = useState(0)
  const current = USE_CASES[active]!

  return (
    <Section alt>
      <div className="text-center mb-12">
        <SectionLabel>Use Cases</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-semibold mt-4" style={{ color: textPrimary }}>
          Built for Speed-Critical Decisions
        </h2>
      </div>

      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-center gap-1 mb-10 flex-wrap">
          {USE_CASES.map((uc, i) => (
            <button
              key={uc.id}
              onClick={() => setActive(i)}
              className="relative px-5 py-2.5 text-sm font-medium rounded-lg transition-colors"
              style={{ color: active === i ? textPrimary : textMuted }}
            >
              {active === i && (
                <motion.div
                  layoutId="tab-active"
                  className="absolute inset-0 rounded-lg"
                  style={{ background: cardBg, border: `1px solid ${border}`, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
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
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease }}
            className="ent-card p-8 sm:p-10"
          >
            <div className="flex items-start gap-5">
              <div className="p-3 rounded-xl shrink-0" style={{ background: bgAlt }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={textSecondary} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {current.icon}
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold" style={{ color: textPrimary }}>{current.headline}</h3>
                <p className="mt-3 text-[15px] leading-relaxed" style={{ color: textSecondary }}>{current.body}</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Section>
  )
}

/* ──────────────────── 6. VELOCITY CONCEPT ────────────────────── */

function VelocityConcept() {
  return (
    <Section>
      <div className="text-center mb-12">
        <SectionLabel>Core Concept</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-semibold mt-4" style={{ color: textPrimary }}>
          Velocity Over Volume
        </h2>
      </div>

      <FadeIn>
        <div className="mx-auto max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-14">
            <div className="ent-card p-8 text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ border: `1px solid ${border}` }}>
                <svg width="36" height="36" viewBox="0 0 40 40" style={{ color: '#D4D4D8' }}>
                  <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M20 4 A16 16 0 0 1 36 20" fill="currentColor" opacity="0.3" />
                  <path d="M20 4 A16 16 0 0 0 8 30" fill="currentColor" opacity="0.15" />
                </svg>
              </div>
              <p className="text-[11px] uppercase tracking-wider mb-2" style={{ color: textMuted }}>Traditional Sentiment</p>
              <p className="text-xl font-semibold font-mono" style={{ color: '#D4D4D8' }}>62% negative</p>
            </div>

            <div className="ent-card p-8 text-center" style={{ borderColor: borderHover }}>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center overflow-hidden relative" style={{ border: `1px solid ${borderHover}` }}>
                <SentimentViz className="opacity-50" />
              </div>
              <p className="text-[11px] uppercase tracking-wider mb-2" style={{ color: textSecondary }}>Sentiment Velocity</p>
              <p className="text-xl font-semibold font-mono" style={{ color: textPrimary }}>4× acceleration</p>
            </div>
          </div>

          <blockquote className="text-center px-4">
            <p className="text-[clamp(1rem,2.2vw,1.35rem)] leading-[1.7]" style={{ color: textMuted }}>
              62% negative is a number.
              <br />
              Negative sentiment accelerating at{' '}
              <strong style={{ color: textPrimary }}>4× the normal rate</strong>,
              <br />
              concentrated in{' '}
              <strong style={{ color: textPrimary }}>3 geographies</strong>,
              <br />
              matching a pattern that precedes sustained backlash within{' '}
              <strong style={{ color: textPrimary }}>48 hours</strong>
              <br />
              — that&apos;s intelligence.
            </p>
          </blockquote>
        </div>
      </FadeIn>
    </Section>
  )
}

/* ──────────────────── 7. FEATURES GRID ───────────────────────── */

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
    <Section alt>
      <div className="text-center mb-12">
        <SectionLabel>Capabilities</SectionLabel>
        <h2 className="text-[clamp(1.75rem,4vw,2.5rem)] font-semibold mt-4" style={{ color: textPrimary }}>
          Intelligence Infrastructure
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURES.map((f, i) => (
          <FadeIn key={f.title} delay={i * 0.07}>
            <div className="ent-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
              <h3 className="text-sm font-semibold mb-2" style={{ color: textPrimary }}>{f.title}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: textSecondary }}>{f.desc}</p>
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  )
}

/* ─────────────────── 8. LIVE DATA STRIP ──────────────────────── */

const LIVE_EVENTS = [
  { name: 'Fed Rate Decision', dir: '↑', pct: '+3.2%', velocity: '2.3×', data: [30, 35, 33, 40, 45, 42, 50, 55, 53, 60] },
  { name: 'Apple Earnings Q2', dir: '↓', pct: '-1.4%', velocity: '1.8×', data: [60, 58, 55, 50, 48, 52, 45, 43, 40, 38] },
  { name: 'Gaza Ceasefire', dir: '↑', pct: '+4.7%', velocity: '3.1×', data: [20, 25, 30, 28, 35, 40, 50, 55, 60, 65] },
  { name: 'UK Election Polls', dir: '↓', pct: '-2.1%', velocity: '1.5×', data: [50, 48, 45, 42, 40, 38, 35, 33, 30, 28] },
  { name: 'OPEC Output Cut', dir: '↑', pct: '+5.1%', velocity: '4.2×', data: [25, 30, 35, 45, 50, 48, 55, 60, 65, 70] },
]

function LiveDataStrip() {
  const doubled = [...LIVE_EVENTS, ...LIVE_EVENTS]
  return (
    <Section>
      <div className="text-center mb-8">
        <p className="text-[13px] tracking-wide" style={{ color: textMuted }}>See what&apos;s trending on Saut right now</p>
      </div>
      <div className="relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-16 z-10" style={{ background: `linear-gradient(to right, ${bg}, transparent)` }} />
        <div className="absolute right-0 top-0 bottom-0 w-16 z-10" style={{ background: `linear-gradient(to left, ${bg}, transparent)` }} />
        <div className="flex items-center gap-4 animate-marquee-slow whitespace-nowrap">
          {doubled.map((e, i) => (
            <div key={i} className="ent-card inline-flex flex-col gap-2 px-5 py-4 min-w-[210px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: textPrimary }}>{e.name}</span>
                <span className="text-[10px] font-mono" style={{ color: e.dir === '↑' ? '#22C55E' : '#EF4444' }}>
                  {e.dir} {e.pct}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <Sparkline data={e.data} width={100} height={24} color={e.dir === '↑' ? '#22C55E' : '#EF4444'} />
                <span className="text-[10px] font-mono" style={{ color: textMuted }}>{e.velocity}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="text-center mt-8">
        <Link href="/" className="text-sm font-medium transition-colors" style={{ color: textSecondary }} onMouseEnter={(e) => e.currentTarget.style.color = textPrimary} onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}>
          Explore all live polls →
        </Link>
      </div>
    </Section>
  )
}

/* ──────────────────────── 9. CTA ─────────────────────────────── */

function CTASection() {
  return (
    <section id="cta" className="py-28 px-6" style={{ background: bgAlt }}>
      <FadeIn>
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-[clamp(1.4rem,3.5vw,2.2rem)] font-semibold leading-snug" style={{ color: textPrimary }}>
            The gap between when the world reacts and when you know is measured in hours.
          </h2>
          <p className="mt-3 text-[clamp(1.4rem,3.5vw,2.2rem)] font-semibold leading-snug" style={{ color: textMuted }}>
            We close it to minutes.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4 flex-wrap">
            <a href="mailto:enterprise@saut.app?subject=Enterprise Access Request" className="ent-btn-primary">
              Request Enterprise Access
            </a>
            <Link href="/" className="ent-btn-secondary">
              Explore Live Polls <span className="ml-1 text-xs">→</span>
            </Link>
          </div>
        </div>
      </FadeIn>
    </section>
  )
}

/* ─────────────────── SHARED COMPONENTS ───────────────────────── */

function Section({ children, id, alt }: { children: React.ReactNode; id?: string; alt?: boolean }) {
  return (
    <section id={id} className="py-20 sm:py-28 px-6" style={{ background: alt ? bgAlt : bg }}>
      <div className="mx-auto max-w-6xl">{children}</div>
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
      className="text-[11px] font-mono tracking-[0.2em] uppercase"
      style={{ color: textMuted }}
    >
      {children}
    </motion.p>
  )
}

function FadeIn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease }}
    >
      {children}
    </motion.div>
  )
}

/* ──────────────────── MAIN EXPORT ────────────────────────────── */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen" style={{ background: bg, color: textPrimary }}>
      <style jsx global>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee { animation: marquee 30s linear infinite; }
        .animate-marquee-slow { animation: marquee 45s linear infinite; }

        .ent-card {
          background: ${cardBg};
          border: 1px solid ${border};
          border-radius: 14px;
          transition: all 0.25s ease;
        }
        .ent-card:hover {
          border-color: ${borderHover};
          box-shadow: 0 4px 20px rgba(0,0,0,0.04), 0 1px 6px rgba(0,0,0,0.03);
        }

        .ent-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.75rem;
          background: ${textPrimary};
          color: #FFFFFF;
          font-size: 0.875rem;
          font-weight: 500;
          border-radius: 0.5rem;
          position: relative;
          overflow: hidden;
          transition: transform 0.2s, background 0.2s;
        }
        .ent-btn-primary:hover {
          background: #27272A;
          transform: scale(1.02);
        }

        .ent-btn-secondary {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.75rem;
          background: transparent;
          color: ${textPrimary};
          font-size: 0.875rem;
          font-weight: 500;
          border-radius: 0.5rem;
          border: 1px solid ${border};
          transition: all 0.2s;
        }
        .ent-btn-secondary:hover {
          border-color: ${borderHover};
          background: ${bgAlt};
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
