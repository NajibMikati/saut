'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'

const ease = [0.4, 0, 0.2, 1] as const
const smooth = [0.16, 1, 0.3, 1] as const
const M = 'font-[family-name:var(--font-geist-mono)]'

/* ═══════════════════════════════════════════════════════════
   NAV — same style as the live polls navbar
   ═══════════════════════════════════════════════════════════ */

const NAV_LINKS = [
  ['Live Polls', '/'],
  ['Enterprise', '/enterprise'],
  ['About', '/about'],
] as const

function Nav() {
  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <Logo variant="full" />
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className={`px-3 py-2 text-[13px] font-medium transition-colors ${
                label === 'Enterprise' ? 'text-text' : 'text-muted hover:text-text'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <SignedOut>
            <SignInButton>
              <button className="text-xs sm:text-sm text-text/70 hover:text-text transition-colors cursor-pointer whitespace-nowrap">
                Log in
              </button>
            </SignInButton>
            <SignUpButton>
              <button className="rounded-full bg-black px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium text-white transition-colors hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90 cursor-pointer whitespace-nowrap">
                Sign up
              </button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link
              href="/create"
              className="rounded-full bg-black px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium text-white transition-colors hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90 whitespace-nowrap"
            >
              Create
            </Link>
            <UserButton
              appearance={{ elements: { avatarBox: 'h-7 w-7 sm:h-8 sm:w-8' } }}
            />
          </SignedIn>
        </div>
      </div>
      <div className="h-px w-full bg-border" />
    </header>
  )
}

/* ═══════════════════════════════════════════════════════════
   HERO — Step 1
   Matches Linear's hero: massive headline, subtitle,
   small pill, then a GIANT product screenshot below
   ═══════════════════════════════════════════════════════════ */

const WORDS = ['newsrooms', 'enterprises', 'governments', 'markets']

function Hero() {
  const [wi, setWi] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setWi(i => (i + 1) % WORDS.length), 2800)
    return () => clearInterval(id)
  }, [])

  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], [0, -60])
  const imgScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97])

  return (
    <section ref={ref} className="pt-24 sm:pt-32 lg:pt-40 pb-20 lg:pb-28 overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">

        {/* Headline */}
        <motion.h1
          className="text-[clamp(2.5rem,7vw,80px)] font-medium tracking-[-0.03em] leading-[1.08] text-text max-w-[900px]"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
        >
          The sentiment intelligence{' '}
          <br className="hidden sm:block" />
          system for{' '}
          <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.12em', verticalAlign: 'baseline' }}>
            <AnimatePresence mode="wait">
              <motion.span
                key={WORDS[wi]}
                className="absolute left-0 whitespace-nowrap text-text-tertiary"
                initial={{ opacity: 0, y: 36, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -36, filter: 'blur(6px)' }}
                transition={{ duration: 0.45, ease: 'easeInOut' }}
              >
                {WORDS[wi]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          className="mt-5 text-[16px] sm:text-[18px] leading-[1.6] text-muted max-w-[520px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.1 }}
        >
          Purpose-built for measuring how fast the world reacts. Designed for the AI era.
        </motion.p>

        {/* Pill badge */}
        <motion.div
          className="mt-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease, delay: 0.2 }}
        >
          <Link href="/" className={`inline-flex items-center gap-2 text-[13px] text-muted hover:text-text transition-colors ${M}`}>
            <span className="rounded-full bg-text text-bg px-2 py-0.5 text-[11px] font-semibold">New</span>
            Sentiment Velocity Engine v2 →
          </Link>
        </motion.div>

        {/* MASSIVE product screenshot */}
        <motion.div
          className="mt-14 sm:mt-20"
          style={{ y: imgY, scale: imgScale }}
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: smooth, delay: 0.3 }}
        >
          <HeroDashboard />
        </motion.div>

      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   HERO DASHBOARD — full app screen with sidebar
   Looks like a real application you could click on
   ═══════════════════════════════════════════════════════════ */

function HeroDashboard() {
  return (
    <div
      className="rounded-2xl border border-border overflow-hidden"
      style={{ boxShadow: '0 8px 60px rgba(0,0,0,0.08)' }}
    >
      <div className="flex">
        {/* Sidebar */}
        <div className="w-52 bg-bg border-r border-border p-4 hidden md:flex flex-col shrink-0">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-6 h-6 rounded bg-text flex items-center justify-center">
              <span className="text-bg text-[10px] font-bold">S</span>
            </div>
            <span className="text-[13px] font-semibold text-text">SAUT Enterprise</span>
          </div>

          {['Dashboard', 'Signals', 'Velocity', 'Alerts', 'Reports'].map((item, i) => (
            <div key={item} className={`px-3 py-2 rounded-lg text-[13px] mb-0.5 ${i === 0 ? 'bg-card border border-border font-medium text-text shadow-sm' : 'text-muted'}`}>
              {item}
            </div>
          ))}

          <div className="mt-auto pt-4 border-t border-border">
            <div className={`${M} text-[10px] text-text-tertiary tracking-wider mb-2`}>WATCHLISTS</div>
            {['EU Policy', 'Tech Earnings', 'Central Banks'].map(item => (
              <div key={item} className="px-3 py-1.5 text-[13px] text-muted">{item}</div>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 bg-card min-w-0">
          {/* Top bar */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border">
            <div className="flex items-center gap-4">
              <span className="text-[14px] font-semibold text-text">Dashboard</span>
              <span className={`${M} text-[11px] text-text-tertiary`}>Last updated: just now</span>
            </div>
            <div className="flex items-center gap-2">
              <motion.span className="w-2 h-2 rounded-full bg-support" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
              <span className={`${M} text-[11px] text-muted`}>Live</span>
            </div>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-5 pb-3">
            {[
              { label: 'Active Signals', val: '12,847', change: '+847', up: true },
              { label: 'Avg Velocity', val: '3.1×', change: '+0.4×', up: true },
              { label: 'Anomalies', val: '4', change: '+2', up: true },
              { label: 'Platforms', val: '14', change: '—', up: false },
            ].map(s => (
              <div key={s.label} className="p-3.5 rounded-xl bg-bg border border-border">
                <div className={`${M} text-[10px] text-text-tertiary tracking-wider`}>{s.label}</div>
                <div className="text-[20px] font-bold text-text mt-1 tabular-nums">{s.val}</div>
                <div className={`${M} text-[11px] mt-0.5 ${s.up ? 'text-support' : 'text-text-tertiary'}`}>{s.change}</div>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="px-5 pb-3">
            <div className="rounded-xl border border-border p-4">
              <div className="flex justify-between items-center mb-3">
                <span className="text-[13px] font-medium text-text">Sentiment Velocity — Top Events</span>
                <div className={`flex gap-3 ${M} text-[11px] text-text-tertiary`}>
                  <span>24h</span>
                  <span className="text-text font-medium border-b border-text">7d</span>
                  <span>30d</span>
                </div>
              </div>
              <svg viewBox="0 0 500 100" className="w-full" fill="none">
                {[25, 50, 75].map(y => <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="var(--color-border)" strokeWidth="0.5" />)}
                <motion.path d="M0 80 C60 75,100 30,160 42 S250 10,320 22 S420 8,500 18" stroke="var(--color-text)" strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: 'easeOut', delay: 0.8 }} />
                <motion.path d="M0 55 C80 58,130 70,190 64 S280 78,360 74 S450 82,500 70" stroke="var(--color-text-tertiary)" strokeWidth="1.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: 'easeOut', delay: 1 }} />
              </svg>
              <div className={`flex justify-between ${M} text-[9px] text-text-tertiary mt-1.5`}>
                <span>Feb 20</span><span>Feb 22</span><span>Feb 24</span><span>Feb 26</span><span>Today</span>
              </div>
            </div>
          </div>

          {/* Signal rows */}
          <div className="px-5 pb-5">
            <div className="text-[13px] font-medium text-text mb-2">Recent Signals</div>
            <div className="rounded-xl border border-border overflow-hidden">
              {[
                { topic: 'EU Trade Policy Reform', stance: 'Critical', vel: '4.2×', src: 'Reddit, X', time: '2m', dot: 'bg-oppose' },
                { topic: 'Fed Rate Decision Commentary', stance: 'Divided', vel: '3.1×', src: 'News, X', time: '5m', dot: 'bg-pro' },
                { topic: 'Tech Earnings Reactions', stance: 'Bullish', vel: '1.8×', src: 'Reddit', time: '8m', dot: 'bg-support' },
                { topic: 'Climate Summit Outcomes', stance: 'Supportive', vel: '2.4×', src: 'News', time: '12m', dot: 'bg-support' },
                { topic: 'Central Bank Statement', stance: 'Critical', vel: '3.7×', src: 'X, News', time: '15m', dot: 'bg-oppose' },
              ].map((r, i) => (
                <div key={r.topic} className={`flex items-center px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-border' : ''} hover:bg-card-hover transition-colors cursor-pointer`}>
                  <span className={`w-2 h-2 rounded-full ${r.dot} mr-3 shrink-0`} />
                  <span className="flex-1 font-medium text-text truncate">{r.topic}</span>
                  <span className={`${M} text-[11px] text-muted w-16 hidden sm:block`}>{r.stance}</span>
                  <span className={`${M} text-[11px] text-text font-medium tabular-nums w-12`}>{r.vel}</span>
                  <span className="text-[11px] text-text-tertiary w-20 hidden lg:block">{r.src}</span>
                  <span className={`${M} text-[10px] text-text-tertiary w-10 text-right`}>{r.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   PAGE
   ═══════════════════════════════════════════════════════════ */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Nav />
      <Hero />
    </div>
  )
}
