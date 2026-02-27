'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════ */

const ease = [0.4, 0, 0.2, 1] as const
const slowEase = [0.16, 1, 0.3, 1] as const

/* ═══════════════════════════════════════════════════════════════
   NAV — 64px, fixed, backdrop blur on scroll
   Linear pattern: logo left, links center, CTA right
   ═══════════════════════════════════════════════════════════════ */

function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  return (
    <motion.header
      className="fixed top-0 inset-x-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(255,255,255,0.82)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px) saturate(180%)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(20px) saturate(180%)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(0,0,0,0.06)' : '1px solid transparent',
      }}
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease }}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2">
          <Logo variant="full" />
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {([['Product', '/'], ['Enterprise', '/enterprise'], ['About', '/about']] as const).map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className="text-[14px] font-normal text-muted hover:text-text transition-colors duration-200"
            >
              {label}
            </Link>
          ))}
        </nav>

        <a
          href="#cta"
          className="rounded-[8px] bg-text text-bg px-5 py-2 text-[14px] font-semibold hover:scale-[1.03] hover:shadow-lg transition-all duration-200"
        >
          Get Started
        </a>
      </div>
    </motion.header>
  )
}

/* ═══════════════════════════════════════════════════════════════
   HERO — centered, massive headline, product frame below
   Linear pattern: centered text → full-width product visual
   ═══════════════════════════════════════════════════════════════ */

const AUDIENCES = ['newsrooms', 'enterprises', 'governments', 'markets']

function Hero() {
  const [wordIdx, setWordIdx] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setWordIdx(i => (i + 1) % AUDIENCES.length), 2800)
    return () => clearInterval(id)
  }, [])

  const containerRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ['start start', 'end start'] })
  const frameY = useTransform(scrollYProgress, [0, 1], [0, -80])
  const frameScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95])

  return (
    <section ref={containerRef} className="relative pt-[200px] pb-[120px] lg:pt-[240px] lg:pb-[160px] overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        {/* Centered text block */}
        <motion.div
          className="text-center max-w-[900px] mx-auto"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
        >
          <h1 className="text-[clamp(3rem,7vw,80px)] font-medium tracking-[-0.03em] leading-[1.1] text-text">
            The sentiment intelligence
            <br />
            platform for{' '}
            <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.12em', verticalAlign: 'baseline' }}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={AUDIENCES[wordIdx]}
                  className="absolute left-0 whitespace-nowrap text-text-tertiary"
                  initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -40, filter: 'blur(8px)' }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}
                >
                  {AUDIENCES[wordIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>

          <motion.p
            className="mt-6 text-[18px] leading-[1.6] text-muted max-w-[600px] mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.15 }}
          >
            Purpose-built for measuring how fast the world reacts.
            Designed for teams that need to know before it becomes a headline.
          </motion.p>

          <motion.div
            className="mt-10 flex flex-wrap gap-4 justify-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.25 }}
          >
            <a
              href="#cta"
              className="rounded-[10px] bg-text text-bg px-8 py-[14px] text-[15px] font-semibold hover:scale-[1.04] hover:shadow-xl transition-all duration-200"
            >
              Request Access
            </a>
            <Link
              href="/"
              className="rounded-[10px] border border-border text-muted px-8 py-[14px] text-[15px] font-semibold hover:border-separator hover:text-text transition-all duration-200"
            >
              Explore Live Polls
            </Link>
          </motion.div>
        </motion.div>

        {/* Product frame */}
        <motion.div
          className="mt-16 lg:mt-20"
          style={{ y: frameY, scale: frameScale }}
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: slowEase, delay: 0.35 }}
        >
          <ProductFrame height="clamp(360px, 50vw, 640px)" />
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   PRODUCT FRAME — empty placeholder for real dashboard
   Browser-style chrome, empty interior, clean and intentional
   ═══════════════════════════════════════════════════════════════ */

function ProductFrame({ height = '500px', label }: { height?: string; label?: string }) {
  return (
    <div
      className="w-full rounded-[16px] border border-border overflow-hidden bg-card"
      style={{
        height,
        boxShadow: '0 0 0 1px rgba(0,0,0,0.03), 0 20px 80px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04)',
      }}
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-2 h-11 px-4 border-b border-border bg-bg">
        <div className="flex gap-[7px]">
          <span className="w-[10px] h-[10px] rounded-full bg-separator/60" />
          <span className="w-[10px] h-[10px] rounded-full bg-separator/60" />
          <span className="w-[10px] h-[10px] rounded-full bg-separator/60" />
        </div>
        <div className="ml-4 flex-1 max-w-[280px] h-[28px] rounded-md bg-bg border border-border flex items-center px-3">
          <span className="text-[11px] text-text-tertiary font-[family-name:var(--font-geist-mono)]">saut.app/dashboard</span>
        </div>
      </div>

      {/* Empty content area with subtle grid */}
      <div className="relative w-full" style={{ height: 'calc(100% - 44px)' }}>
        {/* Subtle dot grid pattern */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: 'radial-gradient(circle, currentColor 0.8px, transparent 0.8px)',
          backgroundSize: '24px 24px',
        }} />

        {/* Subtle radial gradient for depth */}
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0.01) 0%, transparent 70%)',
        }} />

        {/* Optional label */}
        {label && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[12px] font-[family-name:var(--font-geist-mono)] tracking-[0.15em] text-text-tertiary/50 uppercase">{label}</span>
          </div>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   TRUST BAR
   Linear pattern: company logos in a row
   SAUT: audience categories (no fake logos)
   ═══════════════════════════════════════════════════════════════ */

function TrustBar() {
  const categories = ['Newsrooms', 'Enterprises', 'Governments', 'Financial Institutions', 'Research Teams']
  return (
    <section className="py-16 border-y border-border/50">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <motion.div
          className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <span className="text-[13px] text-text-tertiary mr-4">Designed for</span>
          {categories.map((cat, i) => (
            <motion.span
              key={cat}
              className="text-[14px] font-medium text-muted/70 hover:text-text transition-colors duration-200 cursor-default"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08, ease }}
              viewport={{ once: true }}
            >
              {cat}
            </motion.span>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   FEATURE INTRO — two-tone headline + 3 value cards
   Linear pattern: "A new species of product tool" + 3 cards
   ═══════════════════════════════════════════════════════════════ */

function FeatureIntro() {
  const cards = [
    {
      label: 'VELOCITY ENGINE',
      title: 'Velocity over volume',
      desc: 'We measure how fast things are changing, not how big the pile is. Speed of shift is the signal that matters.',
      illustration: <IllustrationVelocity />,
    },
    {
      label: 'SIGNAL ARCHITECTURE',
      title: 'Signal over noise',
      desc: 'Every feature makes the signal clearer, not louder. Stance classification, not keyword counting.',
      illustration: <IllustrationSignal />,
    },
    {
      label: 'NEUTRAL INFRASTRUCTURE',
      title: 'Neutral by design',
      desc: 'Infrastructure, not editorial. Every position represented fairly. The platform has no opinion.',
      illustration: <IllustrationNeutral />,
    },
  ]

  return (
    <section className="py-[120px] lg:py-[160px]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <motion.h2
          className="text-[clamp(2rem,5vw,64px)] font-medium tracking-[-0.02em] leading-[1.15] max-w-[1000px]"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          viewport={{ once: true }}
        >
          <span className="text-text">A new category of intelligence.</span>{' '}
          <span className="text-text-tertiary">Purpose-built for measuring public reaction velocity, with real-time classification at its core.</span>
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-5 mt-20">
          {cards.map((card, i) => (
            <motion.div
              key={card.label}
              className="rounded-[24px] border border-border bg-card p-10 lg:p-12 flex flex-col cursor-pointer group"
              style={{ minHeight: 450, boxShadow: '0 0 0 0 transparent' }}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{
                y: -4,
                boxShadow: '0 20px 60px rgba(0,0,0,0.06)',
                borderColor: 'var(--color-separator)',
              }}
              transition={{ duration: 0.5, delay: i * 0.1, ease }}
              viewport={{ once: true }}
            >
              <span className="text-[11px] font-semibold tracking-[0.08em] text-text-tertiary">{card.label}</span>

              <div className="my-8 flex-1 flex items-center justify-center text-text-tertiary/30 group-hover:text-text-tertiary/50 transition-colors duration-500">
                {card.illustration}
              </div>

              <h3 className="text-[18px] font-semibold text-text leading-[1.4] mb-3">{card.title}</h3>
              <p className="text-[15px] text-muted leading-[1.65]">{card.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function IllustrationVelocity() {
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

function IllustrationSignal() {
  return (
    <svg width="180" height="140" viewBox="0 0 180 140" fill="none" stroke="currentColor" strokeWidth="1.2">
      {[20, 50, 80, 110, 140].map((x, i) => {
        const heights = [50, 75, 110, 65, 45]
        return (
          <motion.rect
            key={x}
            x={x}
            y={130 - heights[i]!}
            width="16"
            height={heights[i]}
            rx="4"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true }}
            style={{ transformOrigin: 'bottom' }}
          />
        )
      })}
      <line x1="10" y1="38" x2="170" y2="38" strokeDasharray="4 8" opacity="0.2" />
      <line x1="10" y1="130" x2="170" y2="130" opacity="0.15" />
    </svg>
  )
}

function IllustrationNeutral() {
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

/* ═══════════════════════════════════════════════════════════════
   FEATURE SECTION — headline + description + product frame
   Linear pattern: label → 52px headline → description → visual
   ═══════════════════════════════════════════════════════════════ */

function FeatureSection({ label, headline, description, features, visual, reverse }: {
  label: string
  headline: string
  description: string
  features: { title: string; desc: string }[]
  visual?: React.ReactNode
  reverse?: boolean
}) {
  return (
    <section className="py-[120px] lg:py-[160px]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        {/* Label */}
        <motion.p
          className="text-[12px] font-semibold tracking-[0.15em] uppercase text-text-tertiary mb-5"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          viewport={{ once: true }}
        >
          {label}
        </motion.p>

        {/* Headline */}
        <motion.h2
          className="text-[clamp(1.75rem,4vw,52px)] font-medium tracking-[-0.02em] leading-[1.15] text-text max-w-[800px]"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          viewport={{ once: true }}
        >
          {headline}
        </motion.h2>

        {/* Description */}
        <motion.p
          className="mt-5 text-[16px] leading-[1.65] text-muted max-w-[600px]"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.1 }}
          viewport={{ once: true }}
        >
          {description}
        </motion.p>

        {/* Visual */}
        {visual && (
          <motion.div
            className="mt-12 lg:mt-16"
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: slowEase, delay: 0.15 }}
            viewport={{ once: true }}
          >
            {visual}
          </motion.div>
        )}

        {/* Feature bullets — 3-column grid */}
        <div className={`grid md:grid-cols-3 gap-8 lg:gap-12 mt-14 lg:mt-20 ${reverse ? '' : ''}`}>
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.1, ease }}
              viewport={{ once: true }}
            >
              <h3 className="text-[15px] font-semibold text-text mb-2">{f.title}</h3>
              <p className="text-[14px] leading-[1.65] text-muted">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   API CODE BLOCK — the one visual that's real (not a mockup)
   ═══════════════════════════════════════════════════════════════ */

function ApiCodeBlock() {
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
    <div
      className="rounded-[16px] bg-[#0a0a0a] border border-[#1e1e1e] overflow-hidden"
      style={{ boxShadow: '0 20px 80px rgba(0,0,0,0.15), 0 4px 16px rgba(0,0,0,0.08)' }}
    >
      {/* Terminal chrome */}
      <div className="flex items-center gap-3 h-11 px-5 border-b border-[#1e1e1e]">
        <div className="flex gap-[7px]">
          <span className="w-[10px] h-[10px] rounded-full bg-[#333]" />
          <span className="w-[10px] h-[10px] rounded-full bg-[#333]" />
          <span className="w-[10px] h-[10px] rounded-full bg-[#333]" />
        </div>
        <span className="ml-3 font-[family-name:var(--font-geist-mono)] text-[11px] text-[#555]">api.saut.app</span>
      </div>

      {/* Code */}
      <div className="p-6 lg:p-8 font-[family-name:var(--font-geist-mono)] text-[13px] leading-[1.8]">
        {lines.map(([text, color], i) => (
          <motion.div
            key={i}
            className={color}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05, ease }}
            viewport={{ once: true }}
          >
            {text || '\u00A0'}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   TESTIMONIALS — Linear pattern: colored background cards
   SAUT: philosophy statements (no fake customer quotes)
   ═══════════════════════════════════════════════════════════════ */

function Testimonials() {
  return (
    <section className="py-[120px] lg:py-[160px]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Card 1 — Blue */}
          <motion.div
            className="rounded-[20px] p-10 lg:p-12 flex flex-col justify-between"
            style={{ background: '#EFF6FF', minHeight: 340 }}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
            viewport={{ once: true }}
          >
            <p className="text-[clamp(1.25rem,2.5vw,28px)] font-medium leading-[1.4] tracking-[-0.01em] text-[#1e3a5f]">
              &ldquo;62% negative&rdquo; is a number. Negative sentiment accelerating at 4× the normal rate, concentrated in 3 geographies, matching a pattern that precedes sustained backlash — that&apos;s intelligence.
            </p>
            <div className="mt-8 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#3b82f6]/15 flex items-center justify-center">
                <span className="text-[14px] font-bold text-[#2563eb]">S</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#1e3a5f]">The SAUT Thesis</p>
                <p className="text-[13px] text-[#1e3a5f]/60">Why velocity matters</p>
              </div>
            </div>
          </motion.div>

          {/* Card 2 — Yellow */}
          <motion.div
            className="rounded-[20px] p-10 lg:p-12 flex flex-col justify-between"
            style={{ background: '#FEFCE8', minHeight: 340 }}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.1 }}
            viewport={{ once: true }}
          >
            <p className="text-[clamp(1.25rem,2.5vw,28px)] font-medium leading-[1.4] tracking-[-0.01em] text-[#713f12]">
              Traditional sentiment analysis tells you what people think. We tell you how fast they&apos;re changing their minds — and whether that speed is historically unusual.
            </p>
            <div className="mt-8 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#eab308]/15 flex items-center justify-center">
                <span className="text-[14px] font-bold text-[#a16207]">V</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#713f12]">Velocity Intelligence</p>
                <p className="text-[13px] text-[#713f12]/60">The core differentiator</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   USE CASES — 4 cards grid
   Linear pattern: changelog grid / feature grid
   ═══════════════════════════════════════════════════════════════ */

function UseCases() {
  const cases = [
    { color: '#3b82f6', title: 'Newsroom Intelligence', desc: 'Read the room before you publish. See if backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate.' },
    { color: '#ef4444', title: 'Enterprise Early Warning', desc: 'Early-warning intelligence around earnings calls, product launches, and crisis events. Know before it becomes a headline.' },
    { color: '#10b981', title: 'Government Confidence', desc: 'Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Replace slow-cycle surveys.' },
    { color: '#f59e0b', title: 'Financial Sentiment Alpha', desc: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark against prediction markets.' },
  ]

  return (
    <section className="py-[120px] lg:py-[160px]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <motion.p
          className="text-[12px] font-semibold tracking-[0.15em] uppercase text-text-tertiary mb-5"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          viewport={{ once: true }}
        >
          USE CASES
        </motion.p>

        <motion.h2
          className="text-[clamp(1.75rem,4vw,52px)] font-medium tracking-[-0.02em] leading-[1.15] text-text max-w-[800px] mb-16"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          viewport={{ once: true }}
        >
          Intelligence for every decision-maker
        </motion.h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cases.map((c, i) => (
            <motion.div
              key={c.title}
              className="rounded-[16px] border border-border bg-card p-7 cursor-pointer group"
              style={{ boxShadow: '0 0 0 0 transparent' }}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{
                y: -3,
                boxShadow: '0 12px 40px rgba(0,0,0,0.06)',
                borderColor: 'var(--color-separator)',
              }}
              transition={{ duration: 0.4, delay: i * 0.08, ease }}
              viewport={{ once: true }}
            >
              <div className="w-2 h-2 rounded-full mb-5" style={{ background: c.color }} />
              <h3 className="text-[16px] font-semibold text-text leading-[1.4] mb-2">{c.title}</h3>
              <p className="text-[14px] leading-[1.65] text-muted">{c.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CTA — massive centered headline + buttons
   Linear pattern: "Built for the future. Available today."
   ═══════════════════════════════════════════════════════════════ */

function CTA() {
  return (
    <section id="cta" className="py-[160px] lg:py-[200px] text-center">
      <div className="max-w-[900px] mx-auto px-6 lg:px-10">
        <motion.h2
          className="text-[clamp(2.5rem,6vw,80px)] font-medium tracking-[-0.03em] leading-[1.1] text-text"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          viewport={{ once: true }}
        >
          Built for the speed at which the world now operates.
        </motion.h2>

        <motion.div
          className="mt-12 flex flex-wrap gap-4 justify-center"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease }}
          viewport={{ once: true }}
        >
          <a
            href="mailto:enterprise@saut.app?subject=Enterprise Access"
            className="rounded-[10px] bg-text text-bg px-8 py-4 text-[15px] font-semibold hover:scale-[1.04] hover:shadow-xl transition-all duration-200"
          >
            Request Enterprise Access
          </a>
          <Link
            href="/"
            className="rounded-[10px] border border-border text-muted px-8 py-4 text-[15px] font-semibold hover:border-separator hover:text-text transition-all duration-200"
          >
            Explore Live Polls
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   PAGE COMPOSITION
   ═══════════════════════════════════════════════════════════════ */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Nav />
      <Hero />
      <TrustBar />
      <FeatureIntro />

      {/* Divider */}
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <FeatureSection
        label="INGESTION"
        headline="Capture signals across every platform in real time"
        description="Saut monitors Reddit, X, global news, and forums across regions and languages. It doesn't count mentions — it measures engagement acceleration."
        visual={<ProductFrame height="clamp(300px, 40vw, 500px)" label="Ingestion Dashboard" />}
        features={[
          { title: 'Multi-platform monitoring', desc: 'Continuously monitors Reddit, X, news wires, and forums. Real-time, not batched.' },
          { title: 'Stance classification', desc: 'Every post classified as support, opposition, or uncertainty relative to the specific topic.' },
          { title: 'Geographic tagging', desc: 'Voices tagged by origin geography. Surface divergence across regions.' },
        ]}
      />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <FeatureSection
        label="VELOCITY"
        headline="Track the speed of public reaction"
        description="Sentiment velocity — not snapshots but trajectories. How fast opinion is changing, in what direction, and whether the pattern is historically unusual."
        visual={<ProductFrame height="clamp(300px, 40vw, 500px)" label="Velocity Dashboard" />}
        features={[
          { title: 'Velocity curves', desc: 'Time-series showing how fast opinion shifts — direction, acceleration, and deceleration as a continuous signal.' },
          { title: 'Polarization indicators', desc: 'Measures how divided opinion is, not just which side is winning.' },
          { title: 'Historical pattern matching', desc: 'Every reading compared against historical baselines. "Is this speed normal?" becomes quantifiable.' },
        ]}
      />

      <Testimonials />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <FeatureSection
        label="ANOMALY DETECTION"
        headline="Know when something breaks from the pattern"
        description="Automatic detection when reaction patterns deviate from baselines. Early warning for reputational crises, policy backlash, and market-moving shifts."
        visual={<ProductFrame height="clamp(300px, 40vw, 500px)" label="Alerts Dashboard" />}
        features={[
          { title: 'Statistical deviation', desc: 'Compares current velocity against historical baselines. Alerts when patterns are genuinely unusual.' },
          { title: 'Custom thresholds', desc: 'Set thresholds per topic, geography, or portfolio. Get notified when signals cross them.' },
          { title: 'Real-time delivery', desc: 'Alerts via webhook, email, or Slack. Plugs into your existing monitoring infrastructure.' },
        ]}
      />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <UseCases />

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10"><div className="border-t border-border" /></div>

      <FeatureSection
        label="API & INTEGRATIONS"
        headline="Plug into your existing workflow"
        description="API access, data exports, and enterprise integrations. Sentiment velocity as infrastructure, not just a product."
        visual={<ApiCodeBlock />}
        features={[
          { title: 'REST API', desc: 'Programmatic access to polls, voices, sentiment data, and velocity metrics. Authenticated via API key.' },
          { title: 'Webhook alerts', desc: 'Push real-time events to your infrastructure. Structured JSON to your endpoint.' },
          { title: 'Data exports', desc: 'Export poll data as CSV or generate reports with velocity charts and geographic context.' },
        ]}
      />

      <CTA />
    </div>
  )
}
