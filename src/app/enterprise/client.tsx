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
   HERO — Linear-exact spacing
   pill → headline → subtitle → massive product frame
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
  const imgY = useTransform(scrollYProgress, [0, 1], [0, -80])
  const imgScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.96])

  return (
    <section ref={ref} className="pt-32 sm:pt-40 lg:pt-48 pb-24 lg:pb-36 overflow-hidden">
      <div className="max-w-[1060px] mx-auto px-5 sm:px-8">

        {/* Pill badge — above headline, like Linear */}
        <motion.div
          className="mb-6 sm:mb-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease, delay: 0 }}
        >
          <Link
            href="/"
            className={`${BODY} inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] text-muted hover:text-text hover:border-text/20 transition-all`}
          >
            <span className="rounded-full bg-text text-bg px-2 py-[1px] text-[11px] font-semibold leading-tight">New</span>
            Sentiment Velocity Engine v2
            <span className="text-text-tertiary">→</span>
          </Link>
        </motion.div>

        {/* Headline */}
        <motion.h1
          className="text-[clamp(2.25rem,6.5vw,72px)] font-[500] tracking-[-0.04em] leading-[1.06] text-text"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
        >
          The sentiment intelligence{' '}
          <br className="hidden sm:block" />
          system for{' '}
          <span className="relative inline-flex overflow-hidden align-bottom" style={{ height: '1.12em', verticalAlign: 'baseline' }}>
            <AnimatePresence mode="wait">
              <motion.span
                key={WORDS[wi]}
                className="absolute left-0 whitespace-nowrap text-text-tertiary"
                initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -40, filter: 'blur(8px)' }}
                transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
              >
                {WORDS[wi]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.h1>

        {/* Subtitle — Inter font, generous spacing */}
        <motion.p
          className={`${BODY} mt-6 sm:mt-8 text-[17px] sm:text-[19px] leading-[1.7] text-muted max-w-[540px] font-normal`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease, delay: 0.12 }}
        >
          Purpose-built for measuring how fast the world reacts.
          <br className="hidden sm:block" />
          Designed for the AI era.
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          className="mt-8 sm:mt-10 flex items-center gap-4"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.2 }}
        >
          <Link
            href="/"
            className={`${BODY} rounded-full bg-text text-bg px-6 py-2.5 text-[14px] font-medium hover:opacity-90 transition-opacity`}
          >
            Get started
          </Link>
          <Link
            href="/"
            className={`${BODY} rounded-full border border-border text-text px-6 py-2.5 text-[14px] font-medium hover:bg-card transition-colors`}
          >
            Contact sales
          </Link>
        </motion.div>

        {/* MASSIVE product frame */}
        <motion.div
          className="mt-20 sm:mt-28 lg:mt-32"
          style={{ y: imgY, scale: imgScale }}
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: smooth, delay: 0.35 }}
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
