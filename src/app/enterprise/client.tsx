'use client'

import { useState, useEffect, useRef, ReactNode } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import { SentimentViz } from '@/components/enterprise/SentimentViz'
import { Sparkline } from '@/components/enterprise/Sparkline'

/* ═══════════════════════ DESIGN TOKENS ═══════════════════════ */

const t = {
  bg: '#FFFFFF',
  bgAlt: '#FAFAFA',
  card: '#FFFFFF',
  text: '#09090B',
  textSec: '#52525B',
  textMuted: '#71717A',
  textDim: '#A1A1AA',
  border: '#E4E4E7',
  borderHover: '#D4D4D8',
  green: '#22C55E',
  red: '#EF4444',
}

const ease = [0.25, 0.1, 0.25, 1] as const
const easeEntrance = [0.16, 1, 0.3, 1] as const

/* ═══════════════════════ STICKY NAV ═════════════════════════ */

function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled ? 'rgba(255,255,255,0.85)' : 'transparent',
        backdropFilter: scrolled ? 'blur(16px) saturate(180%)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(16px) saturate(180%)' : 'none',
        borderBottom: scrolled ? `1px solid ${t.border}` : '1px solid transparent',
      }}
    >
      <div className="mx-auto max-w-[1200px] px-6 h-14 flex items-center justify-between">
        <Link href="/" className="text-[15px] font-semibold tracking-tight" style={{ color: t.text }}>
          saut
        </Link>
        <div className="hidden sm:flex items-center gap-8">
          {['Product', 'Enterprise', 'About'].map((l) => (
            <Link
              key={l}
              href={l === 'Product' ? '/' : l === 'Enterprise' ? '/enterprise' : '/about'}
              className="text-[13px] transition-colors duration-200"
              style={{ color: t.textMuted }}
              onMouseEnter={(e) => { e.currentTarget.style.color = t.text }}
              onMouseLeave={(e) => { e.currentTarget.style.color = t.textMuted }}
            >
              {l}
            </Link>
          ))}
        </div>
        <a href="#cta" className="text-[13px] font-medium px-4 py-2 rounded-md transition-all duration-200" style={{ background: t.text, color: '#fff' }}>
          Request Access
        </a>
      </div>
    </nav>
  )
}

/* ═══════════════════════ HERO ════════════════════════════════ */

const AUDIENCES = ['newsrooms', 'enterprises', 'governments', 'financial institutions']

function Hero() {
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => setIdx((i) => (i + 1) % AUDIENCES.length), 3000)
    return () => clearInterval(interval)
  }, [])

  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const vizY = useTransform(scrollYProgress, [0, 1], [0, 80])

  return (
    <section ref={ref} className="relative pt-32 pb-24 sm:pt-40 sm:pb-32 overflow-hidden" style={{ background: t.bg }}>
      <motion.div className="absolute inset-0 pointer-events-none" style={{ y: vizY }}>
        <SentimentViz className="opacity-[0.08]" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[900px] px-6">
        <Stagger>
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] mb-8"
            style={{ background: t.bgAlt, border: `1px solid ${t.border}`, color: t.textMuted }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: t.green }} />
            Now tracking 12+ platforms across 30+ countries
          </motion.div>

          <motion.h1 variants={fadeUp} className="text-[clamp(2.2rem,5.5vw,4rem)] font-semibold leading-[1.1] tracking-[-0.025em]" style={{ color: t.text }}>
            Real-time sentiment
            <br />
            intelligence for{' '}
            <span className="relative inline-block" style={{ minWidth: 280 }}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={AUDIENCES[idx]}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -24 }}
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="absolute left-0 whitespace-nowrap"
                  style={{ color: t.textMuted }}
                >
                  {AUDIENCES[idx]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.h1>

          <motion.p variants={fadeUp} className="mt-8 text-[18px] leading-relaxed max-w-[540px]" style={{ color: t.textSec }}>
            Measure how fast the world is reacting — not just what it thinks.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-10 flex items-center gap-4 flex-wrap">
            <a href="#cta" className="ent-btn-primary">Request Enterprise Access</a>
            <a href="#s1" className="ent-btn-ghost">See how it works →</a>
          </motion.div>
        </Stagger>
      </div>
    </section>
  )
}

/* ═══════════════════════ LOGO MARQUEE ════════════════════════ */

const LOGOS = ['Global Newsroom', 'Sovereign Fund', 'Central Bank', 'Fortune 100', 'Government Agency', 'Hedge Fund', 'Policy Institute', 'Media Group']

function LogoBar() {
  const doubled = [...LOGOS, ...LOGOS]
  return (
    <div className="py-16 overflow-hidden" style={{ borderTop: `1px solid ${t.border}`, borderBottom: `1px solid ${t.border}` }}>
      <p className="text-center text-[12px] tracking-[0.15em] uppercase mb-10" style={{ color: t.textDim }}>
        Trusted by institutions that move at the speed of information
      </p>
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-24 z-10" style={{ background: `linear-gradient(to right, ${t.bg}, transparent)` }} />
        <div className="absolute right-0 top-0 bottom-0 w-24 z-10" style={{ background: `linear-gradient(to left, ${t.bg}, transparent)` }} />
        <div className="flex items-center gap-20 animate-marquee whitespace-nowrap">
          {doubled.map((name, i) => (
            <span key={i} className="text-[13px] font-medium tracking-[0.1em] uppercase" style={{ color: '#D4D4D8' }}>{name}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════ NUMBERED SECTIONS ═══════════════════════ */

interface SubFeature { label: string; desc: string }

function NumberedSection({ id, number, tag, headline, description, children, sub, alt }: {
  id?: string; number: string; tag: string; headline: string; description: string
  children?: ReactNode; sub?: SubFeature[]; alt?: boolean
}) {
  return (
    <section id={id} className="py-28 sm:py-36 px-6" style={{ background: alt ? t.bgAlt : t.bg }}>
      <div className="mx-auto max-w-[1000px]">
        <Stagger>
          <motion.p variants={fadeUp} className="text-[12px] font-mono tracking-[0.12em] uppercase mb-6" style={{ color: t.textDim }}>
            {number} {tag} →
          </motion.p>

          <motion.h2 variants={fadeUp} className="text-[clamp(1.75rem,4vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.02em] max-w-[700px]" style={{ color: t.text }}>
            {headline}
          </motion.h2>

          <motion.p variants={fadeUp} className="mt-5 text-[17px] leading-[1.7] max-w-[580px]" style={{ color: t.textSec }}>
            {description}
          </motion.p>

          {children && (
            <motion.div variants={fadeUp} className="mt-12">
              {children}
            </motion.div>
          )}

          {sub && sub.length > 0 && (
            <motion.div variants={fadeUp} className="mt-14 space-y-0" style={{ borderTop: `1px solid ${t.border}` }}>
              {sub.map((s, i) => (
                <Expandable key={i} label={`${number.replace('.0', '')}.${i + 1} ${s.label}`} desc={s.desc} />
              ))}
            </motion.div>
          )}
        </Stagger>
      </div>
    </section>
  )
}

function Expandable({ label, desc }: { label: string; desc: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ borderBottom: `1px solid ${t.border}` }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-5 text-left transition-colors duration-200"
        style={{ color: open ? t.text : t.textMuted }}
        onMouseEnter={(e) => { if (!open) e.currentTarget.style.color = t.textSec }}
        onMouseLeave={(e) => { if (!open) e.currentTarget.style.color = t.textMuted }}
      >
        <span className="text-[14px] font-medium">{label}</span>
        <span className="text-[18px] font-light" style={{ color: t.textDim }}>{open ? '−' : '+'}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease }}
            className="overflow-hidden"
          >
            <p className="pb-6 text-[14px] leading-relaxed max-w-[520px]" style={{ color: t.textSec }}>{desc}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ═══════════════════ PRODUCT VISUAL ═════════════════════════ */

function ProductFrame() {
  return (
    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${t.border}`, boxShadow: '0 2px 8px rgba(0,0,0,0.03), 0 8px 40px rgba(0,0,0,0.05)' }}>
      <div className="flex items-center gap-2 px-4 py-2.5" style={{ background: t.bgAlt, borderBottom: `1px solid ${t.border}` }}>
        <div className="flex gap-1.5">
          <div className="w-[9px] h-[9px] rounded-full" style={{ background: '#D4D4D8' }} />
          <div className="w-[9px] h-[9px] rounded-full" style={{ background: '#D4D4D8' }} />
          <div className="w-[9px] h-[9px] rounded-full" style={{ background: '#D4D4D8' }} />
        </div>
        <div className="flex-1 mx-12">
          <div className="mx-auto max-w-[200px] rounded px-3 py-1 text-[10px] font-mono text-center" style={{ background: '#F4F4F5', color: t.textDim }}>
            saut-byfm.vercel.app
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-5" style={{ background: t.bg }}>
        {/* Mock poll card */}
        <div className="flex items-center gap-3 mb-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono" style={{ background: '#EFF6FF', color: '#3B82F6' }}>DYNAMIC</span>
          <span className="text-[11px] font-mono" style={{ color: t.textDim }}>Economics · North America</span>
        </div>
        <p className="text-[18px] font-semibold leading-snug" style={{ color: t.text }}>
          Will the Fed cut rates in Q3?
        </p>

        {/* Vote bars */}
        <div className="space-y-3 mt-4">
          {[
            { label: 'Yes — Cut rates', pct: 52, color: t.green },
            { label: 'No — Hold steady', pct: 31, color: t.red },
            { label: 'Unsure', pct: 17, color: '#D4D4D8' },
          ].map((o) => (
            <div key={o.label} className="flex items-center gap-3">
              <span className="text-[12px] w-28 shrink-0" style={{ color: t.textSec }}>{o.label}</span>
              <div className="flex-1 h-[6px] rounded-full overflow-hidden" style={{ background: '#F4F4F5' }}>
                <div className="h-full rounded-full" style={{ width: `${o.pct}%`, background: o.color, opacity: 0.7 }} />
              </div>
              <span className="text-[12px] font-mono w-10 text-right" style={{ color: t.textMuted }}>{o.pct}%</span>
            </div>
          ))}
        </div>

        {/* Mini voice cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          {[
            { platform: 'X', stance: 'Bullish', text: 'Bond market already pricing in 3 cuts...' },
            { platform: 'Reddit', stance: 'Bearish', text: 'Inflation is sticky — premature to cut...' },
            { platform: 'Forum', stance: 'Neutral', text: 'Depends on next CPI print, too early...' },
          ].map((v) => (
            <div key={v.text} className="p-3 rounded-lg" style={{ border: `1px solid ${t.border}` }}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{
                  background: v.stance === 'Bullish' ? '#F0FDF4' : v.stance === 'Bearish' ? '#FEF2F2' : '#F4F4F5',
                  color: v.stance === 'Bullish' ? t.green : v.stance === 'Bearish' ? t.red : t.textDim,
                }}>{v.stance}</span>
                <span className="text-[9px]" style={{ color: t.textDim }}>{v.platform}</span>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: t.textSec }}>{v.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════ VELOCITY QUOTE ═════════════════════════ */

function VelocityQuote() {
  return (
    <section className="py-28 sm:py-36 px-6" style={{ background: t.bg }}>
      <FadeIn>
        <blockquote className="mx-auto max-w-[720px] text-center">
          <p className="text-[clamp(1.1rem,2.5vw,1.5rem)] leading-[1.8]" style={{ color: t.textDim }}>
            &ldquo;62% negative&rdquo; is a number.
            <br />
            Negative sentiment accelerating at{' '}
            <strong style={{ color: t.text }}>4× the normal rate</strong>,
            <br />
            concentrated in{' '}
            <strong style={{ color: t.text }}>3 geographies</strong>,
            <br />
            matching a pattern that precedes sustained backlash within{' '}
            <strong style={{ color: t.text }}>48 hours</strong>
            <br />
            — that&apos;s intelligence.
          </p>
        </blockquote>
      </FadeIn>
    </section>
  )
}

/* ═══════════════════ LIVE STRIP ══════════════════════════════ */

const LIVE = [
  { name: 'Fed Rate Decision', dir: '↑', pct: '+3.2%', vel: '2.3×', d: [30, 35, 33, 40, 45, 42, 50, 55, 53, 60] },
  { name: 'Apple Earnings Q2', dir: '↓', pct: '-1.4%', vel: '1.8×', d: [60, 58, 55, 50, 48, 52, 45, 43, 40, 38] },
  { name: 'Gaza Ceasefire', dir: '↑', pct: '+4.7%', vel: '3.1×', d: [20, 25, 30, 28, 35, 40, 50, 55, 60, 65] },
  { name: 'UK General Election', dir: '↓', pct: '-2.1%', vel: '1.5×', d: [50, 48, 45, 42, 40, 38, 35, 33, 30, 28] },
  { name: 'OPEC Output Cut', dir: '↑', pct: '+5.1%', vel: '4.2×', d: [25, 30, 35, 45, 50, 48, 55, 60, 65, 70] },
]

function LiveStrip() {
  const doubled = [...LIVE, ...LIVE]
  return (
    <section className="py-20 overflow-hidden" style={{ borderTop: `1px solid ${t.border}`, borderBottom: `1px solid ${t.border}` }}>
      <p className="text-center text-[12px] font-mono tracking-[0.12em] uppercase mb-8" style={{ color: t.textDim }}>
        Latest sentiment signals
      </p>
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-20 z-10" style={{ background: `linear-gradient(to right, ${t.bg}, transparent)` }} />
        <div className="absolute right-0 top-0 bottom-0 w-20 z-10" style={{ background: `linear-gradient(to left, ${t.bg}, transparent)` }} />
        <div className="flex items-center gap-4 animate-marquee-slow whitespace-nowrap">
          {doubled.map((e, i) => (
            <div key={i} className="inline-flex flex-col gap-2.5 px-5 py-4 rounded-xl min-w-[220px]" style={{ border: `1px solid ${t.border}`, background: t.card }}>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium" style={{ color: t.text }}>{e.name}</span>
                <span className="text-[11px] font-mono" style={{ color: e.dir === '↑' ? t.green : t.red }}>{e.dir} {e.pct}</span>
              </div>
              <div className="flex items-center justify-between">
                <Sparkline data={e.d} width={110} height={22} color={e.dir === '↑' ? t.green : t.red} />
                <span className="text-[10px] font-mono" style={{ color: t.textDim }}>{e.vel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════ CTA ════════════════════════════════════ */

function CTA() {
  return (
    <section id="cta" className="py-32 sm:py-40 px-6" style={{ background: t.bgAlt }}>
      <FadeIn>
        <div className="text-center max-w-[620px] mx-auto">
          <h2 className="text-[clamp(1.5rem,3.5vw,2.25rem)] font-semibold leading-[1.2] tracking-[-0.02em]" style={{ color: t.text }}>
            The gap between when the world reacts and when you know is measured in hours.
          </h2>
          <p className="mt-4 text-[clamp(1.5rem,3.5vw,2.25rem)] font-semibold leading-[1.2] tracking-[-0.02em]" style={{ color: t.textDim }}>
            We close it to minutes.
          </p>
          <div className="mt-12 flex items-center justify-center gap-4 flex-wrap">
            <a href="mailto:enterprise@saut.app?subject=Enterprise Access Request" className="ent-btn-primary">Request Enterprise Access</a>
            <Link href="/" className="ent-btn-ghost">Explore live polls →</Link>
          </div>
        </div>
      </FadeIn>
    </section>
  )
}

/* ═══════════════════ ANIMATION HELPERS ═══════════════════════ */

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0 },
}

function Stagger({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      transition={{ staggerChildren: 0.08 }}
    >
      {children}
    </motion.div>
  )
}

function FadeIn({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: easeEntrance }}
    >
      {children}
    </motion.div>
  )
}

/* ═══════════════════ MAIN PAGE ═══════════════════════════════ */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen" style={{ background: t.bg, color: t.text }}>
      <style jsx global>{`
        @keyframes marquee { 0% { transform: translateX(0) } 100% { transform: translateX(-50%) } }
        .animate-marquee { animation: marquee 28s linear infinite }
        .animate-marquee-slow { animation: marquee 50s linear infinite }
        .ent-btn-primary {
          display: inline-flex; align-items: center; gap: .5rem;
          padding: .75rem 1.75rem; background: ${t.text}; color: #fff;
          font-size: .875rem; font-weight: 500; border-radius: .5rem;
          position: relative; overflow: hidden; transition: background .2s, transform .2s;
        }
        .ent-btn-primary:hover { background: #27272A; transform: scale(1.02); }
        .ent-btn-primary::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.12), transparent);
          transform: translateX(-100%); transition: transform .6s;
        }
        .ent-btn-primary:hover::after { transform: translateX(100%); }
        .ent-btn-ghost {
          display: inline-flex; align-items: center; gap: .5rem;
          padding: .75rem 1.75rem; font-size: .875rem; font-weight: 500;
          border-radius: .5rem; color: ${t.textSec};
          transition: color .2s;
        }
        .ent-btn-ghost:hover { color: ${t.text}; }
      `}</style>

      <Nav />

      <Hero />

      <LogoBar />

      {/* ── 1.0 INGEST ── */}
      <NumberedSection
        id="s1"
        number="1.0"
        tag="Ingest"
        headline="Capture signals across 12+ platforms in real time"
        description="Reddit, X, global news, forums, prediction markets — every post classified by stance, geography, and credibility. Not just counted."
        alt
        sub={[
          { label: 'Multi-platform ingestion', desc: 'Saut continuously monitors Reddit, X, global news wires, forums, and prediction markets. Posts are fetched in real time, not batched — you see what\'s happening now, not what happened an hour ago.' },
          { label: 'Stance classification', desc: 'Every post is classified by an AI layer into support, opposition, or uncertainty relative to the topic. Not just sentiment polarity — directional stance on the specific question.' },
          { label: 'Geographic tagging', desc: 'Voices are tagged by origin geography when available. The same event triggers different reactions in different places — Saut surfaces the divergence.' },
          { label: 'Source credibility scoring', desc: 'Automated bot and spam detection filters noise at ingestion. News outlet accounts are separated from personal opinions. Engagement signals weight genuine discourse.' },
        ]}
      >
        <ProductFrame />
      </NumberedSection>

      {/* ── 2.0 MEASURE ── */}
      <NumberedSection
        number="2.0"
        tag="Measure"
        headline="Measure sentiment velocity, not just sentiment"
        description="Traditional tools tell you 62% negative. Saut tells you negative sentiment is accelerating at 4× the normal rate, concentrated in 3 geographies, matching a pattern seen before sustained backlash."
        sub={[
          { label: 'Velocity curves', desc: 'Time-series visualization showing how fast opinion is shifting — direction, acceleration, and deceleration rendered as a continuous signal, not periodic snapshots.' },
          { label: 'Dual-layer signals', desc: 'Passive extraction from public discourse fused with structured micro-polls where participants express conviction intensity. Two independent signals, one integrated picture.' },
          { label: 'Baseline comparison', desc: 'Every velocity reading is compared against historical baselines for similar event types. "Is this reaction speed normal?" becomes a quantifiable answer.' },
        ]}
      />

      <VelocityQuote />

      {/* ── 3.0 ALERT ── */}
      <NumberedSection
        number="3.0"
        tag="Alert"
        headline="Know when reaction patterns break from historical norms"
        description="Automatic alerts when sentiment velocity deviates from baselines — before the pattern becomes a headline. Early warning measured in minutes, not days."
        alt
        sub={[
          { label: 'Anomaly detection', desc: 'Statistical deviation detection compares current sentiment velocity against historical baselines for similar event types. Alerts fire when patterns are genuinely unusual, not just when numbers move.' },
          { label: 'Threshold configuration', desc: 'Set custom thresholds per topic, geography, or portfolio. Get notified when a specific sentiment crosses a velocity or polarization threshold you define.' },
          { label: 'Delivery channels', desc: 'Alerts delivered via webhook, email, or API. Integrate directly into your existing monitoring infrastructure — Slack, PagerDuty, custom dashboards.' },
        ]}
      />

      {/* ── 4.0 UNDERSTAND ── */}
      <NumberedSection
        number="4.0"
        tag="Understand"
        headline="Purpose-built for speed-critical decisions"
        description="Newsrooms, enterprises, governments, and financial institutions each face different versions of the same problem: opinion moves faster than their ability to measure it."
        sub={[
          { label: 'Newsrooms', desc: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate. Give your editors instruments for reading the room at speed.' },
          { label: 'Enterprise risk', desc: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating faster than usual in specific markets.' },
          { label: 'Government & policy', desc: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without waiting for slow-cycle surveys.' },
          { label: 'Financial institutions', desc: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment against prediction markets for alpha generation.' },
        ]}
      />

      {/* ── 5.0 ACT ── */}
      <NumberedSection
        number="5.0"
        tag="Act"
        headline="Integrate velocity intelligence into your workflow"
        description="API access, embeddable widgets, CSV/PDF exports, and webhook integrations. Saut fits into how your team already works."
        alt
        sub={[
          { label: 'REST API', desc: 'Programmatic access to polls, voices, sentiment data, and velocity metrics. Rate-limited by tier, authenticated via API key. Documentation at /api-docs.' },
          { label: 'Embeddable widgets', desc: 'Drop a Saut poll into any webpage with a single iframe embed. Branded or white-label. Real-time vote updates rendered inside the embed.' },
          { label: 'Export & reporting', desc: 'Export poll data as CSV or generate branded PDF reports with velocity charts, source breakdowns, and geographic context. Enterprise tier includes automated scheduled reports.' },
          { label: 'Webhook integrations', desc: 'Push real-time events to your infrastructure. New poll, vote threshold crossed, anomaly detected — delivered as structured JSON to your endpoint.' },
        ]}
      />

      <LiveStrip />

      <CTA />
    </div>
  )
}
