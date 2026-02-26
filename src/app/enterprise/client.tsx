'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

const EASE = [0.25, 0.1, 0.25, 1] as const
const EASE_ENTRANCE = [0.16, 1, 0.3, 1] as const
const STAGGER = 0.08

/* ─── Nav ─────────────────────────────────────────────────── */

function EnterpriseNav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(250,250,250,0.82)' : 'transparent',
        backdropFilter: scrolled ? 'blur(16px) saturate(180%)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(16px) saturate(180%)' : 'none',
        borderBottom: scrolled ? '1px solid var(--color-border)' : '1px solid transparent',
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-6">
        <Link href="/" className="shrink-0">
          <Logo variant="full" />
        </Link>

        <nav className="hidden sm:flex items-center gap-8">
          {[
            { label: 'Product', href: '/' },
            { label: 'Enterprise', href: '/enterprise' },
            { label: 'About', href: '/about' },
          ].map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className="text-[13px] font-medium text-text-tertiary hover:text-text transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <a
          href="#contact"
          className="rounded-full bg-text px-4 py-1.5 text-[13px] font-medium text-bg transition-opacity hover:opacity-85"
        >
          Request Access
        </a>
      </div>
    </header>
  )
}

/* ─── Animation primitives ────────────────────────────────── */

const fadeUpVariant = {
  hidden: { opacity: 0, y: 36 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE_ENTRANCE, delay: i * STAGGER },
  }),
}

function RevealGroup({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
    >
      {children}
    </motion.div>
  )
}

function Reveal({ children, i = 0, className }: { children: ReactNode; i?: number; className?: string }) {
  return (
    <motion.div custom={i} variants={fadeUpVariant} className={className}>
      {children}
    </motion.div>
  )
}

/* ─── Hero ────────────────────────────────────────────────── */

const AUDIENCES = ['newsrooms', 'enterprises', 'governments', 'financial institutions']

function Hero() {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % AUDIENCES.length), 3000)
    return () => clearInterval(id)
  }, [])

  return (
    <section className="relative px-6 pt-36 pb-28 sm:pt-44 sm:pb-36">
      <div className="mx-auto max-w-[900px]">
        <RevealGroup>
          <Reveal i={0}>
            <p className="text-[12px] font-mono tracking-[0.12em] uppercase text-text-tertiary mb-6">
              Enterprise Intelligence Platform
            </p>
          </Reveal>

          <Reveal i={1}>
            <h1 className="text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-text">
              Real-time sentiment intelligence
              <br className="hidden sm:block" />
              {' '}for{' '}
              <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.15em', minWidth: 240, verticalAlign: 'baseline' }}>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={AUDIENCES[idx]}
                    className="absolute left-0 text-text-tertiary whitespace-nowrap"
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -28 }}
                    transition={{ duration: 0.4, ease: 'easeInOut' }}
                  >
                    {AUDIENCES[idx]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </h1>
          </Reveal>

          <Reveal i={2}>
            <p className="mt-6 text-[17px] sm:text-[18px] leading-[1.7] text-text-secondary max-w-[560px]">
              Measure how fast the world is reacting — not just what it thinks.
            </p>
          </Reveal>

          <Reveal i={3}>
            <div className="mt-10 flex items-center gap-4 flex-wrap">
              <a
                href="#contact"
                className="rounded-full bg-text px-6 py-2.5 text-[14px] font-medium text-bg transition-opacity hover:opacity-85"
              >
                Request Enterprise Access
              </a>
              <Link
                href="/"
                className="text-[14px] font-medium text-text-tertiary hover:text-text transition-colors"
              >
                See it live →
              </Link>
            </div>
          </Reveal>
        </RevealGroup>
      </div>
    </section>
  )
}

/* ─── Numbered section ────────────────────────────────────── */

interface SubFeature {
  label: string
  desc: string
}

function NumberedSection({
  id,
  number,
  tag,
  headline,
  description,
  visual,
  sub,
  alt,
}: {
  id?: string
  number: string
  tag: string
  headline: string
  description: string
  visual?: ReactNode
  sub?: SubFeature[]
  alt?: boolean
}) {
  return (
    <section
      id={id}
      className="px-6"
      style={{
        paddingTop: 'clamp(80px, 10vw, 144px)',
        paddingBottom: 'clamp(80px, 10vw, 144px)',
        backgroundColor: alt ? 'var(--color-bg)' : 'var(--color-card)',
      }}
    >
      <div className="mx-auto max-w-[900px]">
        <RevealGroup>
          <Reveal i={0}>
            <p className="text-[12px] font-mono tracking-[0.1em] uppercase text-text-tertiary mb-5">
              {number} {tag} →
            </p>
          </Reveal>

          <Reveal i={1}>
            <h2 className="text-[clamp(1.5rem,3.5vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-text max-w-[680px]">
              {headline}
            </h2>
          </Reveal>

          <Reveal i={2}>
            <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.75] text-text-secondary max-w-[560px]">
              {description}
            </p>
          </Reveal>

          {visual && (
            <Reveal i={3}>
              <div className="mt-12">{visual}</div>
            </Reveal>
          )}

          {sub && sub.length > 0 && (
            <Reveal i={visual ? 4 : 3}>
              <div className="mt-14 border-t border-border">
                {sub.map((s, i) => (
                  <ExpandableItem
                    key={i}
                    label={`${number.replace('.0', '')}.${i + 1} ${s.label}`}
                    desc={s.desc}
                  />
                ))}
              </div>
            </Reveal>
          )}
        </RevealGroup>
      </div>
    </section>
  )
}

function ExpandableItem({ label, desc }: { label: string; desc: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-b border-border">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-4 sm:py-5 text-left group cursor-pointer"
      >
        <span className={`text-[14px] font-medium transition-colors duration-200 ${open ? 'text-text' : 'text-muted group-hover:text-text-secondary'}`}>
          {label}
        </span>
        <span className="text-[18px] font-light text-text-tertiary transition-transform duration-200" style={{ transform: open ? 'rotate(0)' : 'rotate(0)' }}>
          {open ? '−' : '+'}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            style={{ overflow: 'hidden' }}
          >
            <p className="pb-5 text-[14px] leading-[1.7] text-text-secondary max-w-[520px]">
              {desc}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─── Product visual: real product embed ──────────────────── */

function ProductEmbed() {
  const ref = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)

  return (
    <div
      className="rounded-xl overflow-hidden border border-border"
      style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 6px 24px rgba(0,0,0,0.06)' }}
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-bg border-b border-border">
        <div className="flex gap-1.5">
          <span className="w-[9px] h-[9px] rounded-full bg-separator" />
          <span className="w-[9px] h-[9px] rounded-full bg-separator" />
          <span className="w-[9px] h-[9px] rounded-full bg-separator" />
        </div>
        <div className="flex-1 mx-8">
          <div className="mx-auto max-w-[240px] rounded-md bg-badge px-3 py-1 text-center text-[11px] font-mono text-text-tertiary">
            saut-byfm.vercel.app
          </div>
        </div>
      </div>

      {/* Iframe */}
      <div className="relative bg-card" style={{ height: 'clamp(320px, 50vw, 520px)' }}>
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[13px] text-text-tertiary">Loading live product...</p>
          </div>
        )}
        <iframe
          ref={ref}
          src="https://saut-byfm.vercel.app/"
          className="absolute inset-0 w-full h-full"
          style={{ border: 'none', pointerEvents: 'none', opacity: loaded ? 1 : 0, transition: 'opacity 0.4s' }}
          title="SAUT Live Product"
          loading="lazy"
          onLoad={() => setLoaded(true)}
        />
      </div>
    </div>
  )
}

/* ─── Honest placeholder for unreleased features ──────────── */

function Placeholder({ label }: { label: string }) {
  return (
    <div
      className="rounded-xl border border-dashed border-separator flex items-center justify-center"
      style={{ height: 200 }}
    >
      <p className="text-[13px] text-text-tertiary">{label}</p>
    </div>
  )
}

/* ─── Velocity concept (the "blockquote" section) ─────────── */

function VelocityConcept() {
  return (
    <section className="px-6" style={{ paddingTop: 'clamp(80px, 10vw, 144px)', paddingBottom: 'clamp(80px, 10vw, 144px)' }}>
      <motion.div
        className="mx-auto max-w-[720px] text-center"
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.7, ease: EASE_ENTRANCE }}
      >
        <p className="text-[12px] font-mono tracking-[0.1em] uppercase text-text-tertiary mb-8">
          Velocity over volume
        </p>
        <blockquote className="text-[clamp(1.05rem,2.2vw,1.35rem)] leading-[1.85] text-muted">
          &ldquo;62% negative&rdquo; is a number. Negative sentiment accelerating at{' '}
          <strong className="text-text font-semibold">4x the normal rate</strong>, concentrated in{' '}
          <strong className="text-text font-semibold">3 geographies</strong>, matching a pattern that precedes
          sustained backlash within{' '}
          <strong className="text-text font-semibold">48 hours</strong> — that&apos;s intelligence.
        </blockquote>
      </motion.div>
    </section>
  )
}

/* ─── CTA ─────────────────────────────────────────────────── */

function CTA() {
  return (
    <section id="contact" className="px-6 bg-bg" style={{ paddingTop: 'clamp(80px, 10vw, 144px)', paddingBottom: 'clamp(80px, 10vw, 144px)' }}>
      <motion.div
        className="mx-auto max-w-[600px] text-center"
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.7, ease: EASE_ENTRANCE }}
      >
        <h2 className="text-[clamp(1.5rem,3.5vw,2.25rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-text">
          The gap between when the world reacts and when you know is measured in hours.
        </h2>
        <p className="mt-3 text-[clamp(1.5rem,3.5vw,2.25rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-text-tertiary">
          We close it to minutes.
        </p>
        <div className="mt-12 flex items-center justify-center gap-4 flex-wrap">
          <a
            href="mailto:enterprise@saut.app?subject=Enterprise Access Request"
            className="rounded-full bg-text px-6 py-2.5 text-[14px] font-medium text-bg transition-opacity hover:opacity-85"
          >
            Request Enterprise Access
          </a>
          <Link href="/" className="text-[14px] font-medium text-text-tertiary hover:text-text transition-colors">
            Explore live polls →
          </Link>
        </div>
      </motion.div>
    </section>
  )
}

/* ─── Page ────────────────────────────────────────────────── */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-card text-text">
      <EnterpriseNav />

      <Hero />

      {/* Thin divider line like B2C site */}
      <div className="h-px w-full bg-border" />

      {/* ── 1.0 Ingest ── */}
      <NumberedSection
        id="s1"
        number="1.0"
        tag="Ingest"
        headline="Capture signals across platforms in real time"
        description="Saut monitors Reddit, X, global news, and forums across regions and languages. It doesn't count mentions — it measures engagement acceleration and classifies every voice by stance."
        visual={<ProductEmbed />}
        alt
        sub={[
          {
            label: 'Multi-platform monitoring',
            desc: 'Saut continuously monitors Reddit, X, global news wires, and forums. Posts are fetched in real time, not batched — you see what people are saying now, not what they said an hour ago.',
          },
          {
            label: 'Stance classification',
            desc: 'Every post is classified by an AI layer into support, opposition, or uncertainty relative to the specific topic. Not just sentiment polarity — directional stance on the actual question being debated.',
          },
          {
            label: 'Geographic tagging',
            desc: 'Voices are tagged by origin geography when available. The same event triggers different reactions in different regions — Saut surfaces the divergence so you see the full picture.',
          },
        ]}
      />

      {/* ── 2.0 Measure ── */}
      <NumberedSection
        number="2.0"
        tag="Measure"
        headline="Track the speed of public reaction"
        description="Sentiment velocity — not snapshots but trajectories. How fast opinion is changing, in what direction, and whether the pattern is historically unusual."
        sub={[
          {
            label: 'Sentiment velocity curves',
            desc: 'Time-series visualization showing how fast opinion is shifting — direction, acceleration, and deceleration rendered as a continuous signal, not periodic snapshots.',
          },
          {
            label: 'Polarization indicators',
            desc: 'Measures how divided opinion is, not just which side is winning. Increasing polarization on a topic is a fundamentally different signal than a consensus shift.',
          },
          {
            label: 'Historical pattern matching',
            desc: 'Every velocity reading is compared against historical baselines for similar event types. "Is this reaction speed normal?" becomes a quantifiable answer.',
          },
        ]}
      />

      <VelocityConcept />

      {/* ── 3.0 Alert ── */}
      <NumberedSection
        number="3.0"
        tag="Alert"
        headline="Know when something is unusual"
        description="Automatic anomaly detection when reaction patterns deviate from baselines. Early warning for reputational crises, policy backlash, and market-moving sentiment shifts."
        alt
        visual={<Placeholder label="Alert configuration dashboard — in development" />}
        sub={[
          {
            label: 'Anomaly detection',
            desc: 'Statistical deviation detection compares current sentiment velocity against historical baselines for similar event types. Alerts fire when patterns are genuinely unusual, not just when numbers move.',
          },
          {
            label: 'Velocity thresholds',
            desc: 'Set custom thresholds per topic, geography, or portfolio. Get notified when a specific sentiment signal crosses a velocity or polarization threshold you define.',
          },
          {
            label: 'Real-time notifications',
            desc: 'Alerts delivered via webhook, email, or Slack. Integrate directly into your existing monitoring infrastructure without switching tools.',
          },
        ]}
      />

      {/* ── 4.0 Understand ── */}
      <NumberedSection
        number="4.0"
        tag="Understand"
        headline="Intelligence for every decision-maker"
        description="Newsrooms, enterprises, governments, and financial institutions each face different versions of the same problem: opinion moves faster than their ability to measure it."
        sub={[
          {
            label: 'Newsroom intelligence',
            desc: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate. Instruments for reading the room at speed.',
          },
          {
            label: 'Enterprise early warning',
            desc: 'Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that sentiment is accelerating faster than usual in specific markets before it becomes a headline.',
          },
          {
            label: 'Government confidence monitoring',
            desc: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Get early signals of escalating dissatisfaction without waiting for slow-cycle surveys.',
          },
          {
            label: 'Financial sentiment alpha',
            desc: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment acceleration against prediction markets for early directional signals.',
          },
        ]}
      />

      {/* ── 5.0 Integrate ── */}
      <NumberedSection
        number="5.0"
        tag="Integrate"
        headline="Plug into your existing workflow"
        description="API access, data exports, and enterprise integrations. Sentiment velocity as infrastructure, not just a product."
        alt
        visual={<Placeholder label="API documentation — coming soon" />}
        sub={[
          {
            label: 'REST API',
            desc: 'Programmatic access to polls, voices, sentiment data, and velocity metrics. Rate-limited by tier, authenticated via API key.',
          },
          {
            label: 'Webhook alerts',
            desc: 'Push real-time events to your infrastructure. New poll created, vote threshold crossed, anomaly detected — delivered as structured JSON to your endpoint.',
          },
          {
            label: 'Data exports',
            desc: 'Export poll data as CSV or generate reports with velocity charts, source breakdowns, and geographic context. Scheduled automated reports available on enterprise tier.',
          },
        ]}
      />

      <CTA />
    </div>
  )
}
