'use client'

import { useState, useEffect, useRef } from 'react'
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
const MONO = 'font-[family-name:var(--font-geist-mono)]'
const BODY = 'font-[family-name:var(--font-inter)]'

/* ═══════════════════════════════════════════════════════════
   NAV — exact same as the live polls top bar
   ═══════════════════════════════════════════════════════════ */

function Nav() {
  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          <Link href="/" className="shrink-0">
            <Logo variant="full" />
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
   HERO — Linear-exact: headline → subtitle → product
   64px headline, 15px subtitle, no CTA buttons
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
    <section ref={ref} className="overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-10" style={{ paddingTop: '140px' }}>

        {/* Headline — 64px, weight 510, tracking -0.022em, line-height 1:1 */}
        <motion.h1
          className="text-[36px] sm:text-[48px] lg:text-[64px] font-[510] leading-[1] text-text"
          style={{ letterSpacing: '-0.022em' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
        >
          Sentiment intelligence
          <br />
          for{' '}
          <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.05em', verticalAlign: 'baseline' }}>
            <AnimatePresence mode="wait">
              <motion.span
                key={WORDS[wi]}
                className="absolute left-0 whitespace-nowrap text-muted"
                initial={{ opacity: 0, y: 30, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -30, filter: 'blur(6px)' }}
                transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
              >
                {WORDS[wi]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.h1>

        {/* Subtitle — 15px Inter, muted, 32px gap from headline */}
        <motion.p
          className={`${BODY} mt-8 text-[15px] leading-[1.6] font-normal max-w-[460px]`}
          style={{ color: 'rgb(138, 143, 152)' }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease, delay: 0.1 }}
        >
          Purpose-built for measuring how fast the world reacts. Designed for the AI era.
        </motion.p>

        {/* Product frame — ~230px gap from subtitle */}
        <motion.div
          className="mt-[120px] sm:mt-[160px] lg:mt-[200px]"
          style={{ y: imgY, scale: imgScale }}
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: smooth, delay: 0.3 }}
        >
          <HeroDashboard />
        </motion.div>

      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════
   HERO SCREEN — empty product frame placeholder
   Will be replaced with actual dashboard screenshot
   ═══════════════════════════════════════════════════════════ */

function HeroDashboard() {
  return (
    <div
      className="rounded-xl border border-border/80 overflow-hidden bg-card"
      style={{ boxShadow: '0 20px 80px -12px rgba(0,0,0,0.10), 0 0 0 1px rgba(0,0,0,0.03)' }}
    >
      {/* Window chrome */}
      <div className="flex items-center gap-2 px-4 h-11 bg-bg border-b border-border">
        <div className="flex gap-[6px]">
          <span className="w-[10px] h-[10px] rounded-full bg-border" />
          <span className="w-[10px] h-[10px] rounded-full bg-border" />
          <span className="w-[10px] h-[10px] rounded-full bg-border" />
        </div>
        <div className="flex-1 flex justify-center">
          <div className={`${MONO} text-[11px] text-text-tertiary/70 bg-card border border-border rounded-md px-4 py-[3px]`}>
            app.saut.ai/dashboard
          </div>
        </div>
        <div className="w-[54px]" />
      </div>

      {/* Empty screen */}
      <div className="aspect-[16/10] flex items-center justify-center bg-gradient-to-b from-card to-bg/50">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-text/[0.04] border border-border flex items-center justify-center mx-auto mb-4">
            <span className="text-text/20 text-xl font-semibold">S</span>
          </div>
          <p className={`${MONO} text-[10px] text-text-tertiary/60 tracking-[0.15em] uppercase`}>Dashboard coming soon</p>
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
