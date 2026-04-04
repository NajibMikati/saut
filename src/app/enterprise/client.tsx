'use client'

import { useRef, useState, useEffect } from 'react'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'
import {
  SentimentBar, Sparkline, DeltaBadge, VelocityBadge, CategoryPill,
  VoiceCard as DashboardVoiceCard, TimePills, SectionHeader, StatsBar,
} from '@/components/dashboard/ui'

const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const MONO = "'SF Mono', 'Fira Code', 'Fira Mono', Menlo, monospace"
const ease = [0.25, 0.1, 0.25, 1] as const

function useScreen() {
  const [width, setWidth] = useState(1200)
  useEffect(() => {
    const update = () => setWidth(window.innerWidth)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return { mobile: width < 768, tablet: width >= 768 && width < 1024 }
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 28 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, ease, delay }}>
      {children}
    </motion.div>
  )
}

/* ─── Nav ─── */

function Nav() {
  const { mobile } = useScreen()
  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-xl border-b border-gray-200/60 dark:border-white/[0.06]">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between h-14" style={{ paddingLeft: mobile ? 16 : 24, paddingRight: mobile ? 16 : 24 }}>
        <Link href="/" className="shrink-0 flex items-center">
          <Logo variant="full" />
        </Link>
        <div className="flex items-center" style={{ gap: mobile ? 8 : 12 }}>
          <SignedOut>
            <SignInButton>
              <button className="text-[14px] text-gray-500 dark:text-gray-400 bg-transparent border-none cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors" style={{ fontFamily: FONT }}>Log in</button>
            </SignInButton>
            <SignUpButton>
              <button className="text-[14px] font-medium text-white bg-black dark:bg-white dark:text-black rounded-full px-4 py-2 border-none cursor-pointer hover:opacity-90 transition-opacity" style={{ fontFamily: FONT }}>Sign up</button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link href="/create" className="text-[14px] font-medium text-white bg-black dark:bg-white dark:text-black rounded-full px-4 py-2 no-underline hover:opacity-90 transition-opacity" style={{ fontFamily: FONT }}>Create</Link>
            <UserButton appearance={{ elements: { avatarBox: 'h-8 w-8' } }} />
          </SignedIn>
        </div>
      </div>
    </header>
  )
}

/* ─── Isometric Illustrations — continuous animation ─── */

/*
 * Signal: Stacked isometric display panels with a live oscillating wave.
 * Represents real-time sentiment monitoring — data flowing across screens.
 */
function SignalIllustration() {
  const iso = (x: number, y: number, z: number): [number, number] => [
    150 + (x - y) * 0.82,
    120 + (x + y) * 0.47 - z,
  ]
  const panelW = 50, panelD = 35
  const layers = [0, 22, 44, 66, 88]
  const corners = (z: number) => ({
    fl: iso(-panelW, panelD, z),
    fr: iso(panelW, panelD, z),
    br: iso(panelW, -panelD, z),
    bl: iso(-panelW, -panelD, z),
  })

  return (
    <div className="w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 300 240" className="w-[90%] h-[90%]" fill="none">
        {/* Vertical edge lines */}
        {[[-panelW, -panelD], [panelW, -panelD], [panelW, panelD], [-panelW, panelD]].map(([x, y], i) => {
          const [bx, by] = iso(x!, y!, 0)
          const [tx, ty] = iso(x!, y!, 88)
          return <line key={`e${i}`} x1={bx} y1={by} x2={tx} y2={ty} className="stroke-gray-400/10 dark:stroke-white/[0.06]" strokeWidth={0.5} />
        })}

        {/* Stacked panels — each floats gently */}
        {layers.map((z, i) => {
          const c = corners(z)
          const isTop = i === layers.length - 1
          return (
            <motion.g key={i}
              animate={{ y: [0, -3, 0, 3, 0] }}
              transition={{ duration: 4 + i * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
            >
              {/* Panel face */}
              <path
                d={`M${c.fl[0]} ${c.fl[1]} L${c.fr[0]} ${c.fr[1]} L${c.br[0]} ${c.br[1]} L${c.bl[0]} ${c.bl[1]} Z`}
                className={isTop ? 'stroke-gray-700/60 dark:stroke-white/40' : 'stroke-gray-400/25 dark:stroke-white/[0.1]'}
                strokeWidth={isTop ? 1 : 0.7}
                strokeLinejoin="round"
              />
              {/* Grid lines on each panel */}
              {[-20, 0, 20].map(gx => {
                const [lx1, ly1] = iso(gx, panelD, z)
                const [lx2, ly2] = iso(gx, -panelD, z)
                return <line key={`g${i}-${gx}`} x1={lx1} y1={ly1} x2={lx2} y2={ly2} className="stroke-gray-300/15 dark:stroke-white/[0.04]" strokeWidth={0.4} />
              })}
            </motion.g>
          )
        })}

        {/* Oscillating wave on the top panel — continuous */}
        <motion.g
          animate={{ y: [0, -3, 0, 3, 0] }}
          transition={{ duration: 4 + 4 * 0.5, repeat: Infinity, ease: 'easeInOut', delay: 4 * 0.3 }}
        >
          <motion.path
            d=""
            className="stroke-gray-800/70 dark:stroke-white/60"
            strokeWidth={1.2}
            strokeLinecap="round"
            animate={{
              d: [
                `M${iso(-40, 0, 88)[0]} ${iso(-40, 0, 88)[1]} Q${iso(-20, -8, 96)[0]} ${iso(-20, -8, 96)[1]} ${iso(0, 0, 88)[0]} ${iso(0, 0, 88)[1]} Q${iso(20, 8, 80)[0]} ${iso(20, 8, 80)[1]} ${iso(40, 0, 88)[0]} ${iso(40, 0, 88)[1]}`,
                `M${iso(-40, 0, 88)[0]} ${iso(-40, 0, 88)[1]} Q${iso(-20, 8, 80)[0]} ${iso(-20, 8, 80)[1]} ${iso(0, 0, 88)[0]} ${iso(0, 0, 88)[1]} Q${iso(20, -8, 96)[0]} ${iso(20, -8, 96)[1]} ${iso(40, 0, 88)[0]} ${iso(40, 0, 88)[1]}`,
                `M${iso(-40, 0, 88)[0]} ${iso(-40, 0, 88)[1]} Q${iso(-20, -8, 96)[0]} ${iso(-20, -8, 96)[1]} ${iso(0, 0, 88)[0]} ${iso(0, 0, 88)[1]} Q${iso(20, 8, 80)[0]} ${iso(20, 8, 80)[1]} ${iso(40, 0, 88)[0]} ${iso(40, 0, 88)[1]}`,
              ],
            }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Pulsing dot riding the wave */}
          <motion.circle
            r={3}
            className="fill-gray-800/80 dark:fill-white/70"
            animate={{
              cx: [iso(-40, 0, 88)[0], iso(0, 0, 88)[0], iso(40, 0, 88)[0], iso(0, 0, 88)[0], iso(-40, 0, 88)[0]],
              cy: [iso(-40, 0, 88)[1], iso(0, 0, 88)[1], iso(40, 0, 88)[1], iso(0, 0, 88)[1], iso(-40, 0, 88)[1]],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.g>

        {/* Lid ellipse on very top */}
        <motion.ellipse
          cx={150} cy={22} rx={38} ry={14}
          className="stroke-gray-600/30 dark:stroke-white/20"
          strokeWidth={0.8}
          animate={{ ry: [14, 16, 14] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </div>
  )
}

/*
 * Agents: Network of interconnected processing nodes with data particles
 * flowing between them. Central hub node with orbital satellites.
 * Represents AI agents working together in a pipeline.
 */
function AgentsIllustration() {
  const nodes: { x: number; y: number; r: number; primary?: boolean }[] = [
    { x: 150, y: 110, r: 16, primary: true },
    { x: 80, y: 65, r: 10 },
    { x: 220, y: 65, r: 10 },
    { x: 60, y: 140, r: 8 },
    { x: 240, y: 140, r: 8 },
    { x: 110, y: 180, r: 9 },
    { x: 190, y: 180, r: 9 },
    { x: 150, y: 40, r: 7 },
  ]
  const edges: [number, number][] = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
    [1, 7], [2, 7], [1, 3], [2, 4], [5, 3], [6, 4],
  ]

  return (
    <div className="w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 300 230" className="w-[90%] h-[90%]" fill="none">
        {/* Connection lines */}
        {edges.map(([a, b], i) => (
          <line
            key={`l${i}`}
            x1={nodes[a]!.x} y1={nodes[a]!.y}
            x2={nodes[b]!.x} y2={nodes[b]!.y}
            className="stroke-gray-400/20 dark:stroke-white/[0.08]"
            strokeWidth={0.7}
          />
        ))}

        {/* Flowing data particles along edges — continuous */}
        {edges.map(([a, b], i) => (
          <motion.circle
            key={`p${i}`}
            r={2}
            className="fill-gray-600/60 dark:fill-white/40"
            animate={{
              cx: [nodes[a]!.x, nodes[b]!.x],
              cy: [nodes[a]!.y, nodes[b]!.y],
              opacity: [0, 0.8, 0.8, 0],
            }}
            transition={{
              duration: 2.2 + (i % 3) * 0.4,
              repeat: Infinity,
              delay: i * 0.35,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Nodes — outer ring breathes */}
        {nodes.map((n, i) => (
          <g key={`n${i}`}>
            {n.primary && (
              <motion.circle
                cx={n.x} cy={n.y} r={n.r + 6}
                className="stroke-gray-500/20 dark:stroke-white/10"
                strokeWidth={0.6}
                animate={{ r: [n.r + 6, n.r + 10, n.r + 6] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
            <motion.circle
              cx={n.x} cy={n.y}
              className={n.primary
                ? 'stroke-gray-700/70 dark:stroke-white/50'
                : 'stroke-gray-500/40 dark:stroke-white/20'
              }
              strokeWidth={n.primary ? 1.2 : 0.8}
              fill="none"
              animate={{ r: [n.r, n.r + (n.primary ? 2 : 1), n.r] }}
              transition={{ duration: 3 + i * 0.3, repeat: Infinity, ease: 'easeInOut' }}
            />
            {/* Inner dot */}
            <motion.circle
              cx={n.x} cy={n.y} r={n.primary ? 3 : 2}
              className="fill-gray-700/50 dark:fill-white/30"
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
            />
          </g>
        ))}

        {/* Orbiting particle around central node */}
        <motion.circle
          r={2.5}
          className="fill-gray-700/60 dark:fill-white/40"
          animate={{
            cx: [150 + 24, 150, 150 - 24, 150, 150 + 24],
            cy: [110, 110 - 24, 110, 110 + 24, 110],
          }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        />
      </svg>
    </div>
  )
}

/*
 * Velocity: Cascading isometric bars/pages being rapidly dealt —
 * like a deck of cards fanning out. Continuous staggered slide animation.
 * Represents speed of insight delivery.
 */
function VelocityIllustration() {
  const barCount = 9
  const bars = Array.from({ length: barCount }, (_, i) => {
    const progress = i / (barCount - 1)
    return {
      w: 100 + progress * 40,
      x: 70 + i * 7,
      y: 35 + i * 18,
      depth: 10,
      skewX: 14,
      skewY: -7,
    }
  })

  return (
    <div className="w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 300 230" className="w-[90%] h-[90%]" fill="none">
        {bars.map((b, i) => {
          const isLast = i === barCount - 1
          const x = b.x, y = b.y, w = b.w, d = b.depth, sx = b.skewX, sy = b.skewY
          const topFace = `M${x} ${y} L${x + w} ${y} L${x + w + sx} ${y + sy} L${x + sx} ${y + sy} Z`
          const sideFace = `M${x + w} ${y} L${x + w} ${y + d} L${x + w + sx} ${y + sy + d} L${x + w + sx} ${y + sy} Z`
          const frontFace = `M${x} ${y} L${x + w} ${y} L${x + w} ${y + d} L${x} ${y + d} Z`

          return (
            <motion.g
              key={i}
              animate={{ x: [0, -4 - i * 0.5, 0] }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                delay: i * 0.12,
                ease: 'easeInOut',
              }}
            >
              <path
                d={`${topFace} ${frontFace} ${sideFace}`}
                className={isLast
                  ? 'stroke-gray-700/60 dark:stroke-white/40'
                  : `stroke-gray-400/${Math.round(12 + i * 4)} dark:stroke-white/${Math.round(4 + i * 3)}`
                }
                strokeWidth={isLast ? 1 : 0.6}
                strokeLinejoin="round"
              />
              {/* Subtle horizontal line detail on front face */}
              {i > 2 && (
                <line
                  x1={x + 8} y1={y + d * 0.5}
                  x2={x + w - 8} y2={y + d * 0.5}
                  className="stroke-gray-300/15 dark:stroke-white/[0.05]"
                  strokeWidth={0.4}
                />
              )}
            </motion.g>
          )
        })}

        {/* Speed lines — continuous horizontal streaks */}
        {[0, 1, 2, 3, 4].map(i => (
          <motion.line
            key={`s${i}`}
            y1={70 + i * 30}
            y2={70 + i * 30}
            className="stroke-gray-500/20 dark:stroke-white/10"
            strokeWidth={0.8}
            strokeLinecap="round"
            animate={{
              x1: [-60, 320],
              x2: [-20, 360],
              opacity: [0, 0.5, 0.5, 0],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              delay: i * 0.5,
              ease: 'easeOut',
            }}
          />
        ))}
      </svg>
    </div>
  )
}

/* ─── Hero ─── */

function HeroProductMockup() {
  const { mobile } = useScreen()
  const [heroRange, setHeroRange] = useState('24h')

  const heroPolls = [
    { question: 'Will AI replace most entry-level white-collar jobs within 5 years?', category: 'Technology', sentiment: 38, voices: 1204, delta24h: -2.1, spark: [42,41,40,39,40,38,37,38,39,38,37,38] },
    { question: 'Is remote work here to stay or will offices win?', category: 'Economy', sentiment: 61, voices: 891, delta24h: 3.4, spark: [56,57,58,59,58,60,59,60,61,60,61,61] },
    { question: 'Should nuclear energy be the backbone of clean energy?', category: 'Environment', sentiment: 52, voices: 847, delta24h: 1.8, spark: [48,49,50,49,51,50,51,52,51,52,53,52] },
    { question: 'Are electric vehicles actually better for the environment?', category: 'Environment', sentiment: 44, voices: 612, delta24h: -0.9, spark: [46,45,46,44,45,44,43,44,44,45,44,44] },
    { question: 'Is a college degree still worth the cost?', category: 'Economy', sentiment: 33, voices: 523, delta24h: -2.7, spark: [38,37,36,35,35,34,34,33,34,33,33,33] },
    { question: 'Is social media doing more harm than good to society?', category: 'Technology', sentiment: 29, voices: 1891, delta24h: -4.1, spark: [36,35,34,33,32,31,31,30,30,29,29,29] },
  ]

  const heroVoices = [
    { platform: 'X', source: '@future_proof', time: '3h ago', text: "I work in accounting and half my tasks are already automated. Give it 3 years and entry-level roles are gone.", stance: 'Critical', topic: 'AI Jobs' },
    { platform: 'Reddit', source: 'u/techoptimist', time: '5h ago', text: "Every generation panics about new technology. ATMs didn't kill bank tellers. AI will create roles we can't imagine yet.", stance: 'Supportive', topic: 'AI Jobs' },
    { platform: 'X', source: '@displaced_analyst', time: '1h ago', text: "My company just laid off 40 junior analysts and replaced them with an AI pipeline. This isn't hypothetical anymore.", stance: 'Critical', topic: 'AI Jobs' },
  ]

  const heroAlerts = [
    { type: 'velocity_spike', label: 'Velocity spike', monitor: 'Tech & Innovation', summary: 'AI job displacement sentiment dropped 4.1 points in 6 hours', time: '2h ago' },
    { type: 'polarization_shift', label: 'Polarization shift', monitor: 'Climate & Env', summary: 'Nuclear energy voices split 50/50', time: '8h ago' },
  ]

  const ALERT_DOT: Record<string, string> = { velocity_spike: 'bg-red-500', polarization_shift: 'bg-amber-500', sentiment_flip: 'bg-blue-500' }

  return (
    <div className="rounded-[12px] overflow-hidden bg-[#FAFAF9] dark:bg-zinc-900" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)' }}>
      <div className="relative overflow-hidden" style={{ aspectRatio: mobile ? '4 / 3' : '1320 / 700' }}>

        {!mobile && (
          <div className="absolute top-0 left-0 bottom-0 w-[232px] flex flex-col py-3 bg-[#FAFAF9] dark:bg-zinc-900 overflow-hidden text-[13px]">
            <div className="px-2 mb-3">
              <div className="flex items-center gap-2.5 w-full px-2 py-2 rounded-[10px]">
                <div className="w-7 h-7 rounded-[10px] bg-emerald-700 flex items-center justify-center shadow-sm shrink-0">
                  <span className="text-[10px] font-bold text-white tracking-tight">XN</span>
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate">XYZ News</div>
                  <div className="text-[10px] text-gray-400 -mt-0.5">Enterprise</div>
                </div>
                <svg className="w-3 h-3 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
              </div>
            </div>
            <div className="px-2 mb-2">
              <div className="flex items-center gap-2 w-full px-3 py-[6px] rounded-[10px] text-[12px] text-gray-400">
                <svg className="w-[13px] h-[13px]" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
                <span className="flex-1 text-left">Search…</span>
                <kbd className="text-[10px] font-mono bg-stone-100 dark:bg-zinc-800 rounded px-1.5 py-0.5 text-gray-400 leading-none">⌘K</kbd>
              </div>
            </div>
            <div className="px-2 space-y-0.5">
              {[{ l: 'Overview', active: true }, { l: 'Monitors' }, { l: 'All Polls' }, { l: 'Analytics' }, { l: 'Alerts', badge: 2 }].map(n => (
                <div key={n.l} className={`flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] ${n.active ? 'bg-white dark:bg-zinc-800 text-gray-900 dark:text-gray-100 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]' : 'text-gray-500 dark:text-gray-400'}`}>
                  <div className={`w-[15px] h-[15px] rounded-[4px] ${n.active ? 'bg-gray-200 dark:bg-zinc-600' : 'bg-gray-100 dark:bg-zinc-700'}`} />
                  <span className="flex-1">{n.l}</span>
                  {n.badge && <span className="text-[10px] font-semibold bg-red-500 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center">{n.badge}</span>}
                </div>
              ))}
            </div>
            <div className="mt-4 mb-2 px-4"><div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Tools</div></div>
            <div className="px-2 space-y-0.5">
              {['Export', 'API'].map(t => (
                <div key={t} className="flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] text-gray-500 dark:text-gray-400">
                  <div className="w-[15px] h-[15px] rounded-[4px] bg-gray-100 dark:bg-zinc-700" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 mb-2 px-4"><div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Monitors</div></div>
            <div className="px-2 space-y-0.5">
              {[{ l: 'Climate & Environment', c: '#14B8A6', v: 48 }, { l: 'Tech & Innovation', c: '#8B5CF6', v: 61 }, { l: 'Global Economy', c: '#F59E0B', v: 38 }].map(m => (
                <div key={m.l} className="flex items-center gap-2.5 px-3 py-[5px] rounded-[10px] text-[12px] text-gray-500 dark:text-gray-400">
                  <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ backgroundColor: m.c }} />
                  <span className="flex-1 truncate">{m.l}</span>
                  <span className="text-[11px] font-mono tabular-nums text-gray-400">{m.v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={`absolute ${mobile ? 'top-2 left-2 right-2 bottom-2' : 'top-2 left-[232px] right-2 bottom-2'} bg-white dark:bg-zinc-950 rounded-[16px] overflow-hidden flex flex-col shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]`}>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-zinc-800 min-w-0">
            <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Overview</h1>
            <div className="flex items-center gap-3">
              <TimePills value={heroRange} onChange={setHeroRange} options={['24h','7d','30d']} />
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-medium text-gray-400">Live</span>
              </div>
            </div>
          </div>

          <StatsBar items={[
            { label: 'Monitors', value: 3 },
            { label: 'Polls', value: 15 },
            { label: 'Voices', value: '4,891' },
            { label: 'Arabic', value: 312 },
            { label: 'English', value: '4,579' },
            { label: 'Avg Sentiment', value: 44 },
          ]} />

          <div className="flex flex-1 min-h-0">
            <div className={`flex-1 min-w-0 overflow-y-auto ${mobile ? 'p-2.5' : 'px-6 py-4'} space-y-5`}>
              <div>
                <SectionHeader label="Active Alerts" />
                <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                  {heroAlerts.map((evt, i) => {
                    const isVelocity = evt.type === 'velocity_spike'
                    return (
                      <div key={i} className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''} transition-colors duration-150 ${isVelocity ? 'bg-red-50/30 dark:bg-red-950/20 hover:bg-red-50/50' : 'hover:bg-gray-50/50 dark:hover:bg-zinc-800/50'}`}>
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                        <span className="font-medium text-gray-900 dark:text-gray-100">{evt.label}</span>
                        <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} — {evt.summary}</span>
                        <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <SectionHeader label="Top Movers — 24h" />
                <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
                  <table className="w-full table-fixed">
                    <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                      <th className="py-2 px-4 text-left">Poll</th>
                      <th className="py-2 px-2 text-left w-[60px]">Cat</th>
                      <th className="py-2 px-2 text-center w-[50px]">Voices</th>
                      <th className="py-2 px-2 w-[80px]">Sentiment</th>
                      <th className="py-2 px-2 text-center w-[50px]">Δ 24h</th>
                      <th className="py-2 px-2 w-[48px]" />
                    </tr></thead>
                    <tbody>{heroPolls.map((p, i) => (
                      <tr key={i} className="border-b border-gray-50 dark:border-zinc-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150 cursor-pointer">
                        <td className="py-2.5 px-4"><div className="text-[13px] text-gray-900 dark:text-gray-100 font-medium truncate">{p.question}</div></td>
                        <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                        <td className="py-2.5 px-2 text-center text-[12px] font-semibold text-gray-700 dark:text-gray-300 tabular-nums">{p.voices.toLocaleString()}</td>
                        <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                        <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                        <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </div>

            {!mobile && (
              <div className="w-[340px] flex-shrink-0 border-l border-gray-100 dark:border-zinc-800 flex flex-col">
                <div className="sticky top-0 px-5 py-3 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-zinc-800 z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Voice Feed ({heroVoices.length})</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-500 border border-blue-100 dark:border-blue-800">عربي 312</span>
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-50 dark:bg-zinc-800 text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-zinc-700">EN {heroVoices.length}</span>
                    </div>
                  </div>
                </div>
                <div className="flex-1 overflow-hidden px-5">
                  {heroVoices.map((v, i) => (
                    <DashboardVoiceCard key={i} voice={v} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Hero() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, -50])
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97])
  const { mobile } = useScreen()
  const px = mobile ? 20 : 46

  return (
    <section ref={ref} style={{ paddingTop: mobile ? 100 : 160, paddingLeft: px, paddingRight: px }}>
      <div style={{ paddingLeft: mobile ? 0 : 30 }}>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="text-black dark:text-white" style={{ fontSize: mobile ? 40 : 64, fontWeight: 600, lineHeight: mobile ? '44px' : '64px', letterSpacing: mobile ? '-0.8px' : '-1.41px', margin: 0, fontFamily: FONT }}>
          Sentiment intelligence
          <br />
          for teams and organizations
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.1 }} style={{ marginTop: mobile ? 16 : 20, fontSize: mobile ? 14 : 15, lineHeight: '24px', letterSpacing: '-0.17px', color: '#8a8f98', maxWidth: 505, fontFamily: FONT }}>
          Measure how fast the world reacts. Built for the AI era.
        </motion.p>
      </div>

      {!mobile && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.18 }} style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -20, paddingRight: 30 }}>
          <Link href="/" className="inline-flex items-center gap-3 text-[15px] tracking-[-0.17px] text-[#8a8f98] no-underline" style={{ fontFamily: FONT }}>
            <span className="font-semibold text-black dark:text-white">New</span>
            Sentiment Velocity Engine v2 →
          </Link>
        </motion.div>
      )}

      <motion.div
        style={{ marginTop: mobile ? 32 : 60, y: mobile ? 0 : y, scale: mobile ? 1 : scale }}
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
      >
        <HeroProductMockup />
      </motion.div>
    </section>
  )
}

/* ─── Intro ─── */

function IntroSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '60px 20px 0' : '100px 76px 0' }}>
        <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 28 : 48, fontWeight: 600, lineHeight: mobile ? '34px' : '48px', letterSpacing: mobile ? '-0.5px' : '-1.06px', fontFamily: FONT, margin: 0 }}>
          A new kind of intelligence tool.
          <span style={{ color: '#8a8f98' }}>{' '}Built for teams that track public sentiment. AI workflows at its core.</span>
        </h2>
      </div>
    </Reveal>
  )
}

/* ─── Feature Cards ─── */

function FeatureCard({ fig, label, title, description, showBorder, mobile, illustration }: { fig: string; label: string; title: string; description: string; showBorder: boolean; mobile: boolean; illustration: React.ReactNode }) {
  return (
    <div style={{ flex: mobile ? 'none' : 1, width: mobile ? '100%' : undefined, borderRight: !mobile && showBorder ? '1px solid var(--border-color)' : 'none', paddingRight: !mobile && showBorder ? 32 : 0 }} className="group [--border-color:#E5E7EB] dark:[--border-color:rgba(255,255,255,0.06)]">
      <p style={{ fontSize: 11, lineHeight: '16px', color: '#8a8f98', fontFamily: MONO, textTransform: 'uppercase', opacity: 0.35, marginBottom: 10, marginTop: 0 }}>{fig}</p>
      <div className="w-full rounded-[12px] bg-gray-50 dark:bg-[#0A0A0B] border border-gray-200/60 dark:border-white/[0.06] overflow-hidden transition-all duration-500 group-hover:border-gray-300 dark:group-hover:border-white/[0.12] group-hover:shadow-[0_0_30px_rgba(0,0,0,0.04)] dark:group-hover:shadow-[0_0_40px_rgba(255,255,255,0.03)]" style={{ height: mobile ? 200 : 280 }}>
        {illustration}
      </div>
      <p style={{ fontSize: 11.8, lineHeight: '16.8px', color: '#8a8f98', fontFamily: MONO, textTransform: 'uppercase', opacity: 0.5, marginTop: 16, marginBottom: 0 }}>{label}</p>
      <h3 className="text-black dark:text-white" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.17px', lineHeight: '24px', fontFamily: FONT, marginTop: 4 }}>{title}</h3>
      <p style={{ fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', fontFamily: FONT, margin: 0 }}>{description}</p>
    </div>
  )
}

function FeatureCards() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 40 : 32, padding: mobile ? '40px 20px 0' : '60px 76px 0' }}>
        <FeatureCard fig="FIG 0.1" label="SIGNAL" title="Built for sentiment" description="Shaped by the needs of governments and enterprises tracking public opinion." showBorder mobile={mobile} illustration={<SignalIllustration />} />
        <FeatureCard fig="FIG 0.2" label="AGENTS" title="Powered by AI agents" description="Workflows shared by humans and agents. From sourcing voices to generating reports." showBorder mobile={mobile} illustration={<AgentsIllustration />} />
        <FeatureCard fig="FIG 0.3" label="VELOCITY" title="Designed for speed" description="Surfaces what matters. Act on sentiment shifts before they become headlines." showBorder={false} mobile={mobile} illustration={<VelocityIllustration />} />
      </div>
    </Reveal>
  )
}

/* ─── Divider ─── */

function Divider() {
  const { mobile } = useScreen()
  return (
    <div style={{ padding: mobile ? '0 20px' : '0 46px' }}>
      <div className="bg-gradient-to-r from-transparent via-gray-200 dark:via-zinc-800 to-transparent" style={{ height: 1, marginTop: mobile ? 48 : 80 }} />
    </div>
  )
}


/* ─── Section Mockups — real dashboard components, hardcoded data ─── */

const MONITOR_POLLS = [
  { id: 'nuclear', question: 'Should nuclear energy be the backbone of clean energy?', category: 'Environment', sentiment: 52, voices: 847, velocity: 1.6, delta24h: 1.8, spark: [48,49,50,49,51,50,51,52,51,52,53,52] },
  { id: 'evs', question: 'Are EVs actually better for the environment?', category: 'Environment', sentiment: 44, voices: 612, velocity: 1.2, delta24h: -0.9, spark: [46,45,44,45,44,43,44,44,43,44,44,44] },
  { id: 'climate-late', question: 'Is it too late to prevent catastrophic climate change?', category: 'Environment', sentiment: 31, voices: 534, velocity: 1.4, delta24h: -2.3, spark: [36,35,34,33,32,32,31,31,31,31,31,31] },
  { id: 'emissions', question: 'Should developing nations be exempt from emissions targets?', category: 'Environment', sentiment: 57, voices: 357, velocity: 1.1, delta24h: 0.4, spark: [55,55,56,56,56,57,56,57,57,57,57,57] },
]

const DEMO_POLLS = [
  { id: 'ai-jobs', question: 'Will AI replace most entry-level white-collar jobs within 5 years?', category: 'Technology', sentiment: 38, voices: 1204, velocity: 2.8, delta24h: -2.1, spark: [42,41,40,39,40,38,37,38,39,38,37,38] },
  { id: 'remote', question: 'Is remote work here to stay or will offices win?', category: 'Economy', sentiment: 61, voices: 891, velocity: 1.4, delta24h: 3.4, spark: [56,57,58,59,58,60,59,60,61,60,61,61] },
  ...MONITOR_POLLS.slice(0, 2),
]

const DEMO_VOICES = [
  { platform: 'X', source: '@future_proof', time: '3h ago', text: "I work in accounting and half my tasks are already automated. Give it 3 years and entry-level roles are gone.", stance: 'Critical', topic: 'AI Jobs', engagement: 847 },
  { platform: 'Reddit', source: 'u/techoptimist', time: '5h ago', text: "Every generation panics about new technology. ATMs didn't kill bank tellers. AI will create roles we can't imagine yet.", stance: 'Supportive', topic: 'AI Jobs', engagement: 312 },
  { platform: 'X', source: '@displaced_analyst', time: '1h ago', text: "My company just laid off 40 junior analysts and replaced them with an AI pipeline. This isn't hypothetical anymore.", stance: 'Critical', topic: 'AI Jobs', engagement: 1200 },
  { platform: 'Reddit', source: 'u/labor_econ_phd', time: '8h ago', text: "AI will replace some jobs and create others. The real question is whether the transition will be managed or chaotic.", stance: 'Divided', topic: 'AI Jobs', engagement: 189 },
  { platform: 'X', source: '@dev_sarah', time: '12h ago', text: "I use AI tools daily and I'm MORE productive, not replaceable. It's a tool, not a replacement.", stance: 'Supportive', topic: 'AI Jobs', engagement: 234 },
]

function MockupFrame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[12px] overflow-hidden bg-white dark:bg-zinc-950 ${className}`} style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)' }}>
      {children}
    </div>
  )
}

function MonitorSnippet() {
  const { mobile } = useScreen()
  const [timeRange, setTimeRange] = useState('30d')
  const monitorVoices = DEMO_VOICES.slice(0, 3)

  return (
    <MockupFrame>
      <div className="flex flex-col h-full">
        <div className="sticky top-0 z-10 flex items-center gap-3 px-6 py-3.5 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-zinc-800 min-w-0">
          <span className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
          <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: '#14B8A6' }} />
          <span className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Climate & Environment</span>
          <span className="text-[12px] text-gray-400 truncate min-w-0 hidden sm:inline">Tracking sentiment across climate, energy, and environmental policy</span>
          <div className="ml-auto shrink-0"><TimePills value={timeRange} onChange={setTimeRange} /></div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3">
          {[{ l: 'Polls Tracked', v: '4' }, { l: 'Total Voices', v: '2,350' }, { l: 'Avg Sentiment', v: '46' }, { l: 'Platforms', v: 'X, Reddit, HN' }].map(s => (
            <div key={s.l} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3 min-w-0">
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">{s.l}</div>
              <div className="text-[18px] font-semibold text-gray-900 dark:text-gray-100 mt-0.5 truncate">{s.v}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-1 min-h-0">
          <div className="flex-1 min-w-0 overflow-y-auto px-6 py-4 space-y-5">
            <div><SectionHeader label="Tracked Polls" />
            <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden"><table className="w-full table-fixed">
              <thead><tr className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] border-b border-gray-100 dark:border-zinc-800">
                <th className="py-2 px-4 text-left">Poll</th><th className="py-2 px-2 w-[56px]">Cat</th><th className="py-2 px-2 w-[80px]">Sentiment</th>
                <th className="py-2 px-2 text-right w-[56px]">Voices</th><th className="py-2 px-2 text-center w-[48px]">Vel</th><th className="py-2 px-2 text-center w-[44px]">Δ</th><th className="py-2 px-2 w-[48px]" />
              </tr></thead>
              <tbody>{MONITOR_POLLS.map(p => (
                <tr key={p.id} className="border-b border-gray-50 dark:border-zinc-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150 cursor-pointer">
                  <td className="py-2.5 px-4"><div className="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">{p.question}</div></td>
                  <td className="py-2.5 px-2"><CategoryPill cat={p.category} /></td>
                  <td className="py-2.5 px-2"><SentimentBar value={p.sentiment} /></td>
                  <td className="py-2.5 px-2 text-right text-[12px] text-gray-400 tabular-nums">{p.voices.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-center"><VelocityBadge value={p.velocity} /></td>
                  <td className="py-2.5 px-2 text-center"><DeltaBadge value={p.delta24h} /></td>
                  <td className="py-2.5 px-2"><Sparkline data={p.spark} /></td>
                </tr>
              ))}</tbody>
            </table></div></div>
          </div>

          {!mobile && (
            <div className="w-[340px] flex-shrink-0 border-l border-gray-100 dark:border-zinc-800 flex flex-col">
              <div className="sticky top-0 px-5 py-3 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-zinc-800 z-10">
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Recent Voices ({monitorVoices.length})</span>
              </div>
              <div className="flex-1 overflow-y-auto px-5">
                {monitorVoices.map((v, i) => (
                  <DashboardVoiceCard key={i} voice={{ platform: v.platform, source: v.source, time: v.time, text: v.text, stance: v.stance, topic: v.topic }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </MockupFrame>
  )
}

const PLATFORM_META: Record<string, { label: string; icon: string; bg: string; color: string }> = {
  X: { label: 'X', icon: '𝕏', bg: '#E7E7E7', color: '#000' },
  Reddit: { label: 'Reddit', icon: 'r/', bg: '#FF4500', color: '#fff' },
}

const STANCE_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  Critical: { color: '#EF4444', bg: 'rgba(239,68,68,0.06)', border: 'rgba(239,68,68,0.15)' },
  Supportive: { color: '#10B981', bg: 'rgba(16,185,129,0.06)', border: 'rgba(16,185,129,0.15)' },
  Neutral: { color: '#6B7280', bg: 'rgba(107,114,128,0.06)', border: 'rgba(107,114,128,0.15)' },
  Divided: { color: '#F59E0B', bg: 'rgba(245,158,11,0.06)', border: 'rgba(245,158,11,0.15)' },
}

const VOICE_SUMMARIES = [
  'Personal experience with automation in finance sector',
  'Historical comparison of technology adoption cycles',
  'Direct job displacement testimony from corporate layoffs',
  'Nuanced take on managed vs chaotic workforce transition',
  'AI as productivity tool, not workforce replacement',
]

function VoicesSnippet() {
  const [stanceFilter, setStanceFilter] = useState('All')
  const [selected, setSelected] = useState(0)
  const stanceCounts: Record<string, number> = {}
  for (const v of DEMO_VOICES) stanceCounts[v.stance] = (stanceCounts[v.stance] ?? 0) + 1
  const filtered = stanceFilter === 'All' ? DEMO_VOICES : DEMO_VOICES.filter(v => v.stance === stanceFilter)
  const sel = DEMO_VOICES[selected]!

  return (
    <div className="relative">
      <MockupFrame>
        <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center gap-3 mb-2.5">
            <span className="text-gray-400 shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
            <CategoryPill cat="Technology" />
            <span className="text-[11px] text-gray-400">Global</span>
          </div>
          <h1 className="text-[16px] font-semibold text-gray-900 dark:text-gray-100 leading-snug mb-3 max-w-[960px]">{DEMO_POLLS[0]!.question}</h1>
          <div className="flex items-center gap-x-2.5 gap-y-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px]"><span className="font-medium text-gray-400 uppercase tracking-wide">Voices</span><span className="font-semibold text-gray-700 dark:text-gray-300 tabular-nums">{DEMO_VOICES.length}</span></div>
            <span className="w-px h-4 bg-gray-200 dark:bg-zinc-700" />
            {Object.entries(stanceCounts).map(([stance, count]) => {
              const s = STANCE_STYLES[stance]!
              return <span key={stance} className="text-[11px] font-medium px-2.5 py-0.5 rounded-full" style={{ backgroundColor: s.bg, color: s.color, border: `1px solid ${s.border}` }}>{stance} {count}</span>
            })}
          </div>
        </div>
        <div className="flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800">
          {['Insights', 'Voices', 'Breakdown', 'Sources'].map((t, i) => (
            <button key={t} className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-colors duration-150 ${i === 1 ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white' : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
              {t}{t === 'Voices' && <span className="text-[10px] text-gray-400 ml-0.5">({DEMO_VOICES.length})</span>}
            </button>
          ))}
        </div>
        <div className="px-6 py-4 max-w-[960px] mx-auto w-full">
          <div className="flex items-center gap-1.5 mb-4 flex-wrap">
            <button onClick={() => setStanceFilter('All')} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 ${stanceFilter === 'All' ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-zinc-700'}`}>All {DEMO_VOICES.length}</button>
            {Object.entries(stanceCounts).map(([stance, count]) => {
              const s = STANCE_STYLES[stance]!
              return <button key={stance} onClick={() => setStanceFilter(stanceFilter === stance ? 'All' : stance)} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 border ${stanceFilter === stance ? 'ring-2 ring-offset-1 ring-gray-300 dark:ring-zinc-600' : ''}`} style={{ backgroundColor: s.bg, color: s.color, borderColor: s.border }}>{stance} {count}</button>
            })}
          </div>
          <div className="divide-y divide-gray-100 dark:divide-zinc-800">
            {filtered.map((v, i) => {
              const meta = PLATFORM_META[v.platform]
              const sStyle = STANCE_STYLES[v.stance] ?? STANCE_STYLES.Neutral!
              const globalIdx = DEMO_VOICES.indexOf(v)
              const sm = VOICE_SUMMARIES[globalIdx]
              return (
                <div key={i} onClick={() => setSelected(globalIdx)} className={`py-3.5 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 -mx-2 px-2 rounded-lg transition-colors duration-150 group ${globalIdx === selected ? 'bg-gray-50/60 dark:bg-zinc-800/40' : ''}`}>
                  <div className="flex items-start gap-3">
                    {meta && <span className="flex items-center justify-center h-7 w-7 rounded-full text-[9px] font-bold shrink-0 mt-0.5" style={{ backgroundColor: meta.bg, color: meta.color }}>{meta.icon}</span>}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[12px] font-semibold text-gray-800 dark:text-gray-200 truncate">{v.source}</span>
                        <span className="text-[10px] text-gray-300 dark:text-gray-600">&middot;</span>
                        <span className="text-[10px] text-gray-400 tabular-nums shrink-0">{v.time}</span>
                        {v.engagement > 0 && <><span className="text-[10px] text-gray-300 dark:text-gray-600">&middot;</span><span className="text-[10px] text-gray-400 tabular-nums">{v.engagement.toLocaleString()} eng</span></>}
                      </div>
                      {sm && <div className="flex items-start gap-2 mb-1"><span className="text-[11.5px] font-medium text-gray-700 dark:text-gray-300 leading-snug line-clamp-2">{sm}</span></div>}
                      <p className="text-[12px] text-gray-400 leading-[1.5] line-clamp-2">{v.text}</p>
                      <div className="mt-1.5"><span className="text-[10px] font-medium px-2 py-[2px] rounded-full border" style={{ color: sStyle.color, backgroundColor: sStyle.bg, borderColor: sStyle.border }}>{v.stance}</span></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </MockupFrame>
      <div className="absolute top-12 -right-4 sm:right-[-40px] w-[320px] sm:w-[400px] rounded-[12px] bg-white dark:bg-zinc-950 overflow-hidden z-10 hidden lg:block" style={{ border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 8px 30px -4px rgba(0,0,0,0.1), 0 2px 6px rgba(0,0,0,0.04)' }}>
        <div className="px-5 pt-5 pb-3 border-b border-gray-100 dark:border-zinc-800"><div className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">Voice Detail</div></div>
        <div className="px-5 py-4 space-y-4">
          <div className="flex items-center gap-1.5 text-[12px]">
            <span className="font-semibold text-gray-800 dark:text-gray-200">{sel.platform}</span><span className="text-gray-300 dark:text-gray-600">&middot;</span><span className="text-gray-500 dark:text-gray-400">{sel.source}</span>
            <span className="ml-auto text-[10px] font-mono text-gray-300 dark:text-gray-500">{sel.time}</span>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-zinc-700 p-4">
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">What this voice is saying</div>
            <p className="text-[13px] text-gray-800 dark:text-gray-200 leading-[1.6] font-medium">{VOICE_SUMMARIES[selected]}</p>
            <div className="flex items-center gap-2 mt-3"><span className="text-[10px] font-medium px-2 py-[2px] rounded-full border" style={{ color: STANCE_STYLES[sel.stance]?.color, backgroundColor: STANCE_STYLES[sel.stance]?.bg, borderColor: STANCE_STYLES[sel.stance]?.border }}>{sel.stance}</span></div>
          </div>
          <div>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2">Original Post</div>
            <p className="text-[12.5px] text-gray-600 dark:text-gray-300 leading-[1.65] bg-gray-50 dark:bg-zinc-900 rounded-xl p-4 border border-gray-100 dark:border-zinc-800">&ldquo;{sel.text}&rdquo;</p>
          </div>
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em] mb-2.5">Classification</div>
          <div className="rounded-xl border border-gray-100 dark:border-zinc-800 p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Stance</span><span className="px-2 py-[2px] rounded-full text-[10px] font-medium border" style={{ color: STANCE_STYLES[sel.stance]?.color, backgroundColor: STANCE_STYLES[sel.stance]?.bg, borderColor: STANCE_STYLES[sel.stance]?.border }}>{sel.stance}</span></div>
            <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Platform</span><span className="text-gray-700 dark:text-gray-300 font-medium">{sel.platform}</span></div>
            <div className="flex items-start justify-between gap-3 text-[12px]"><span className="text-gray-400">Topic</span><span className="text-gray-700 dark:text-gray-300 font-medium line-clamp-2">{sel.topic}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InsightsSnippet() {
  return (
    <MockupFrame>
      <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800">
        <div className="flex items-center gap-3 mb-2.5">
          <span className="text-gray-400 shrink-0"><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg></span>
          <CategoryPill cat="Technology" />
        </div>
        <h1 className="text-[16px] font-semibold text-gray-900 dark:text-gray-100 leading-snug max-w-[960px]">{DEMO_POLLS[0]!.question}</h1>
      </div>
      <div className="flex items-center gap-0 px-6 border-b border-gray-100 dark:border-zinc-800">
        {['Insights', 'Voices', 'Breakdown', 'Sources'].map((t, i) => (
          <button key={t} className={`flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-colors duration-150 ${i === 0 ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white' : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="px-6 py-5 max-w-[960px] mx-auto w-full space-y-7">
        <section>
          <SectionHeader label="Intelligence Brief" />
          <div className="bg-gray-50/70 dark:bg-zinc-900/50 rounded-[14px] border border-gray-100 dark:border-zinc-800 px-5 py-4">
            <p className="text-[13.5px] text-gray-700 dark:text-gray-300 leading-[1.75]">
              Discourse around AI job displacement has intensified this week following corporate earnings calls mentioning &ldquo;AI efficiency gains.&rdquo; X voices skew heavily pessimistic (62% Critical) driven by firsthand layoff accounts. Reddit is more balanced with strong representation of the &ldquo;augmentation not replacement&rdquo; thesis.
            </p>
          </div>
        </section>
        <section>
          <SectionHeader label="Key Themes" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { name: 'Direct Layoffs', count: 312, desc: 'Companies citing AI in layoff notices across finance and consulting', sentiment: 'negative' },
              { name: 'Historical Comparison', count: 245, desc: 'ATMs, Excel, and past automation cycles as counter-evidence', sentiment: 'positive' },
              { name: 'Retraining Gap', count: 189, desc: 'Transition speed outpacing workforce adaptation programs', sentiment: 'negative' },
              { name: 'Augmentation', count: 178, desc: 'AI as productivity multiplier, not wholesale replacement', sentiment: 'positive' },
            ].map(theme => {
              const sentColor = theme.sentiment === 'positive' ? '#10B981' : '#EF4444'
              return (
                <div key={theme.name} className="rounded-[12px] border border-gray-100 dark:border-zinc-800 px-4 py-3.5 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150">
                  <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                    <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">{theme.name}</span>
                    <span className="text-[10px] font-mono tabular-nums text-gray-400 shrink-0">{theme.count} voices</span>
                  </div>
                  <p className="text-[12px] text-gray-500 dark:text-gray-400 leading-[1.5] mb-2 line-clamp-3">{theme.desc}</p>
                  <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: `${sentColor}10`, color: sentColor, border: `1px solid ${sentColor}20` }}>{theme.sentiment}</span>
                </div>
              )
            })}
          </div>
        </section>
        <section>
          <SectionHeader label="Risk Assessment" />
          <div className="bg-red-50/30 dark:bg-red-950/20 rounded-[14px] border border-red-100/50 dark:border-red-900/30 px-5 py-4">
            <p className="text-[13px] text-gray-700 dark:text-gray-300 leading-[1.65]"><span className="font-semibold">MODERATE</span> - Job displacement is accelerating but concentrated in specific sectors. Monitor for cascading effects in finance, legal, and customer service.</p>
          </div>
        </section>
      </div>
    </MockupFrame>
  )
}

function AlertsSnippet() {
  const [tab, setTab] = useState<'events' | 'rules'>('events')
  const [timeRange, setTimeRange] = useState('7d')
  const active = [
    { type: 'velocity_spike', label: 'Velocity spike', monitor: 'Tech & Innovation', summary: '"AI job displacement" sentiment dropped 4.1pts in 6 hours', time: '2h ago' },
    { type: 'polarization_shift', label: 'Polarization shift', monitor: 'Climate & Env', summary: '"Nuclear energy" voices split 50/50 between Supportive and Critical', time: '8h ago' },
    { type: 'sentiment_flip', label: 'Volume surge', monitor: 'Global Economy', summary: '"Remote work" received 3x normal voice volume after major RTO announcement', time: '1d ago' },
  ]
  const resolved = [
    { type: 'sentiment_flip', label: 'Sentiment flip', monitor: 'Tech & Innovation', summary: '"Social media harm" flipped from Supportive to Critical after teen mental health study', time: '3d ago' },
  ]
  const ALERT_DOT: Record<string, string> = { velocity_spike: 'bg-red-500', polarization_shift: 'bg-amber-500', sentiment_flip: 'bg-blue-500' }

  return (
    <MockupFrame>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-zinc-800 min-w-0">
        <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Alerts</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900">
            {(['events', 'rules'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} className={`px-3 py-0.5 rounded-full text-[11px] font-medium transition-colors duration-150 capitalize ${tab === t ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>{t}</button>
            ))}
          </div>
          <TimePills value={timeRange} onChange={setTimeRange} />
        </div>
      </div>
      <div className="px-6 py-4 space-y-5">
        <div>
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Active ({active.length})</div>
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
            {active.map((evt, i) => {
              const isVelocity = evt.type === 'velocity_spike'
              const isPolar = evt.type === 'polarization_shift'
              const accentBorder = isVelocity ? 'border-l-[3px] border-l-red-400' : isPolar ? 'border-l-[3px] border-l-amber-400' : 'border-l-[3px] border-l-blue-400'
              return (
                <div key={i} className={`flex items-center gap-3 px-4 py-3 text-[13px] ${i > 0 ? 'border-t border-gray-100 dark:border-zinc-800' : ''} transition-colors duration-150 cursor-pointer ${accentBorder} ${isVelocity ? 'bg-red-50/30 dark:bg-red-950/20 hover:bg-red-50/50 dark:hover:bg-red-950/30' : 'hover:bg-gray-50/50 dark:hover:bg-zinc-800/30'}`}>
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isVelocity ? 'animate-pulse' : ''} ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                  <span className="font-medium text-gray-900 dark:text-gray-100">{evt.label}</span>
                  <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} · {evt.summary}</span>
                  <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
                </div>
              )
            })}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em] mb-2">Resolved ({resolved.length})</div>
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 overflow-hidden">
            {resolved.map((evt, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-2.5 text-[13px] opacity-50 hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors duration-150">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ALERT_DOT[evt.type] ?? 'bg-gray-400'}`} />
                <span className="font-medium text-gray-900 dark:text-gray-100">{evt.label}</span>
                <span className="text-gray-500 dark:text-gray-400 truncate flex-1">{evt.monitor} · {evt.summary}</span>
                <span className="text-[10px] font-mono text-gray-300 dark:text-gray-500 flex-shrink-0">{evt.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MockupFrame>
  )
}

function ExportSnippet() {
  const [selected, setSelected] = useState<Set<string>>(new Set(['ai-jobs', 'remote']))
  const [format, setFormat] = useState('csv')
  const [copied, setCopied] = useState(false)
  function togglePoll(id: string) { setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n }) }

  return (
    <MockupFrame>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-zinc-800 min-w-0">
        <h1 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100 truncate min-w-0">Export</h1>
      </div>
      <div className="px-6 py-4 space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center gap-2"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">Quick Export</span></div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-gray-700 dark:text-gray-300">Polls</span><button onClick={() => setSelected(selected.size === DEMO_POLLS.length ? new Set() : new Set(DEMO_POLLS.map(p => p.id)))} className="text-[11px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">{selected.size === DEMO_POLLS.length ? 'Deselect all' : 'Select all'}</button></div>
              <div className="rounded-[10px] border border-gray-200 dark:border-zinc-700 p-2.5 space-y-2">
                {DEMO_POLLS.map(p => (
                  <label key={p.id} className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => togglePoll(p.id)} className="w-4 h-4 rounded border-gray-300 dark:border-zinc-600 text-gray-900 focus:ring-gray-500" />
                    <span className="text-[13px] text-gray-600 dark:text-gray-300">{p.question}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-gray-700 dark:text-gray-300">Format</span>
              <div className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900 w-fit">
                {['csv', 'json', 'pdf'].map(f => (
                  <button key={f} onClick={() => setFormat(f)} className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors duration-150 uppercase ${format === f ? 'bg-gray-900 dark:bg-white text-white dark:text-black' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}>{f}</button>
                ))}
              </div>
            </div>
            <button type="button" className="flex items-center justify-center gap-1.5 w-full py-[8px] rounded-[10px] bg-gray-900 dark:bg-white text-white dark:text-black text-[13px] font-medium hover:opacity-90 transition-opacity">
              Download {selected.size > 0 ? `${selected.size} poll${selected.size > 1 ? 's' : ''}` : ''} {selected.size > 0 && <span className="text-[10px] uppercase opacity-60">{format}</span>}
            </button>
          </div>
          <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex items-center gap-2"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">Scheduled Reports</span></div>
            {[{ label: 'Weekly sentiment digest', detail: 'PDF, Mondays', on: true }, { label: 'Daily data dump', detail: 'JSON, webhook', on: false }].map(s => (
              <div key={s.label} className="flex items-center justify-between rounded-[10px] border border-gray-200 dark:border-zinc-700 p-3">
                <div><p className="text-[13px] font-medium text-gray-900 dark:text-gray-100">{s.label}</p><p className="text-[11px] text-gray-400">{s.detail}</p></div>
                <div className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${s.on ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-zinc-700'}`}>
                  <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${s.on ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </div>
              </div>
            ))}
            <div className="rounded-[12px] border border-gray-100 dark:border-zinc-800 p-4 mt-2">
              <div className="flex items-center gap-2 mb-3"><span className="text-gray-400"><svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></span><span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">API Access</span></div>
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.06em]">Production key</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[12px] font-mono text-gray-500 bg-gray-50 dark:bg-zinc-900 rounded-lg px-3 py-2 border border-gray-100 dark:border-zinc-800 truncate">sk_live_xyznews_••••••••••••</code>
                  <button onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors duration-150 shrink-0">{copied ? 'Copied!' : 'Copy'}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MockupFrame>
  )
}

/* ─── Demo Sections ─── */

function DemoSection({ num, heading, description, mobile, px, mockup, subs }: {
  num: string; heading: React.ReactNode; description: string; mobile: boolean; px: number
  mockup?: React.ReactNode; subs?: { left: [string, string][]; right: [string, string][] }
}) {
  return (
    <Reveal>
      <div style={{ padding: `${mobile ? 48 : 90}px ${px}px 0` }}>
        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 16 : 40 }}>
          <div style={{ width: mobile ? '100%' : 500, paddingLeft: mobile ? 0 : 30, flexShrink: 0 }}>
            <Link href={`#section-${num}`} className="no-underline group">
              <span className="text-[12px] font-medium tracking-[0.06em] uppercase text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors" style={{ fontFamily: MONO }}>{num}</span>
            </Link>
            <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: '12px 0 0' }}>
              {heading}
            </h2>
          </div>
          <div style={{ flex: 1, paddingTop: mobile ? 0 : 36 }}>
            <p className="text-black dark:text-gray-100" style={{ fontSize: mobile ? 18 : 24, letterSpacing: '-0.29px', lineHeight: mobile ? '26px' : '31.92px', fontFamily: FONT, margin: 0 }}>
              {description}
            </p>
          </div>
        </div>
        {mockup && (
          <div style={{ marginTop: mobile ? 32 : 70 }}>{mockup}</div>
        )}
        {subs && (
          <div className={`grid ${mobile ? 'grid-cols-2' : 'grid-cols-4'} gap-0`} style={{ marginTop: mobile ? 20 : 36 }}>
            {[...subs.left, ...subs.right].map(([n, l]) => <SubLabel key={n} n={n} l={l} />)}
          </div>
        )}
      </div>
    </Reveal>
  )
}

function SubLabel({ n, l }: { n: string; l: string }) {
  return (
    <div className="group flex items-center gap-2.5 py-3 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors duration-150 cursor-pointer border-b border-transparent" style={{ fontFamily: FONT }}>
      <span className="text-gray-400 tabular-nums font-mono text-[13px] shrink-0">{n}</span>
      <span className="text-gray-600 dark:text-gray-400 text-[14px] flex-1">{l}</span>
      <span className="text-gray-200 dark:text-zinc-700 group-hover:text-gray-400 dark:group-hover:text-zinc-500 transition-colors duration-150 text-[14px] shrink-0">+</span>
    </div>
  )
}

/* ─── The Signal ─── */

function SignalEntry({ tag, title, summary, date, isNew, mobile }: { tag: string; title: string; summary: string; date: string; isNew?: boolean; mobile?: boolean }) {
  return (
    <div style={{ flex: mobile ? 'none' : 1, width: mobile ? '100%' : undefined, display: 'flex', flexDirection: 'column', paddingBottom: mobile ? 24 : 0, borderBottom: mobile ? '1px solid' : 'none', marginBottom: mobile ? 24 : 0 }} className="border-gray-100 dark:border-zinc-800">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span className={`text-[10px] font-semibold tracking-[0.08em] uppercase px-2 py-[3px] rounded ${isNew ? 'bg-black dark:bg-white text-white dark:text-black' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-gray-400'}`} style={{ fontFamily: MONO }}>{tag}</span>
      </div>
      <h4 className="text-black dark:text-white" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.17px', lineHeight: '24px', fontFamily: FONT, margin: 0 }}>{title}</h4>
      <p style={{ fontSize: 15, letterSpacing: '-0.17px', lineHeight: '24px', color: '#8a8f98', fontFamily: FONT, margin: '8px 0 0', maxWidth: mobile ? undefined : 280 }}>{summary}</p>
      <p style={{ fontSize: 11.8, lineHeight: '16.8px', color: '#9CA3AF', fontFamily: MONO, textTransform: 'uppercase', marginTop: 20 }}>{date}</p>
    </div>
  )
}

function SignalSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '48px 20px 0' : '90px 76px 0' }}>
        <div style={{ display: 'flex', alignItems: mobile ? 'flex-start' : 'baseline', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 4 : 12 }}>
          <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, lineHeight: mobile ? '36px' : '48px', letterSpacing: mobile ? '-0.7px' : '-1.06px', fontFamily: FONT, margin: 0 }}>The Signal</h2>
          <span style={{ fontSize: 14, color: '#9CA3AF', fontFamily: FONT }}>Latest dispatches</span>
        </div>
        <div className="border-t border-gray-200 dark:border-zinc-800" style={{ marginTop: mobile ? 32 : 60, paddingTop: mobile ? 24 : 32 }}>
          <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: 0 }}>
            <SignalEntry tag="New" title="AI-powered voice extraction" summary="Automatically surface the most relevant voices from social conversations for every poll." date="Apr 18, 2026" isNew mobile={mobile} />
            <SignalEntry tag="Analytics" title="Regional sentiment breakdowns" summary="View sentiment data sliced by geographic region with real-time map visualizations." date="Apr 4, 2026" mobile={mobile} />
            {!mobile && <>
              <SignalEntry tag="Integrations" title="SAUT MCP for developer tools" summary="Connect SAUT to your existing tools with the Model Context Protocol server." date="Mar 21, 2026" mobile={mobile} />
              <SignalEntry tag="Core" title="Response velocity tracking" summary="Measure how fast public opinion shifts with real-time velocity metrics on every poll." date="Mar 8, 2026" mobile={mobile} />
            </>}
          </div>
        </div>
        <Link href="/" className="inline-flex items-center gap-1.5 text-[15px] tracking-[-0.17px] leading-6 text-[#8a8f98] no-underline hover:text-gray-600 dark:hover:text-gray-300 transition-colors" style={{ marginTop: mobile ? 8 : 40, fontFamily: FONT }}>
          All dispatches <span className="text-gray-500">→</span>
        </Link>
      </div>
    </Reveal>
  )
}

/* ─── Stats ─── */

function BigStatCard({ value, label, mobile }: { value: string; label: string; mobile?: boolean }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', padding: mobile ? '20px 8px' : '32px 16px' }}>
      <p className="text-black dark:text-white" style={{ fontSize: mobile ? 32 : 48, fontWeight: 600, letterSpacing: '-1px', lineHeight: 1, fontFamily: FONT, margin: 0 }}>{value}</p>
      <p style={{ fontSize: mobile ? 11 : 13, color: '#9CA3AF', fontFamily: FONT, margin: '8px 0 0' }}>{label}</p>
    </div>
  )
}

function StatsSection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '48px 20px 0' : '90px 46px 0' }}>
        {mobile ? (
          <div className="border-t border-b border-gray-200 dark:border-zinc-800">
            <div className="flex">
              <BigStatCard value="12M+" label="Sentiment signals processed" mobile />
              <BigStatCard value="< 2s" label="Average poll generation time" mobile />
            </div>
            <div className="h-px bg-gray-200 dark:bg-zinc-800" />
            <div className="flex">
              <BigStatCard value="140+" label="Countries with active coverage" mobile />
              <BigStatCard value="99.9%" label="Platform uptime" mobile />
            </div>
          </div>
        ) : (
          <div className="flex border-t border-b border-gray-200 dark:border-zinc-800">
            <BigStatCard value="12M+" label="Sentiment signals processed" />
            <div className="w-px bg-gray-200 dark:bg-zinc-800 self-stretch" />
            <BigStatCard value="< 2s" label="Average poll generation time" />
            <div className="w-px bg-gray-200 dark:bg-zinc-800 self-stretch" />
            <BigStatCard value="140+" label="Countries with active coverage" />
            <div className="w-px bg-gray-200 dark:bg-zinc-800 self-stretch" />
            <BigStatCard value="99.9%" label="Platform uptime" />
          </div>
        )}
      </div>
    </Reveal>
  )
}

/* ─── CTA ─── */

function CTASection() {
  const { mobile } = useScreen()
  return (
    <Reveal>
      <div style={{ padding: mobile ? '60px 20px 60px' : '120px 46px 80px', textAlign: 'center' }}>
        <h2 className="text-black dark:text-white" style={{ fontSize: mobile ? 40 : 72, fontWeight: 600, lineHeight: mobile ? '44px' : '72px', letterSpacing: mobile ? '-0.8px' : '-1.58px', fontFamily: FONT, margin: '0 auto' }}>
          Built for the future.
          <br />
          Available today.
        </h2>
        <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', justifyContent: 'center', gap: 12, marginTop: mobile ? 24 : 32 }}>
          <Link href="/signup" className="inline-flex items-center justify-center rounded-md bg-black dark:bg-white text-white dark:text-black text-[15px] font-semibold no-underline hover:opacity-90 transition-opacity" style={{ height: mobile ? 48 : 40, padding: '0 20px', fontFamily: FONT }}>Get started</Link>
          <Link href="/enterprise/contact" className="inline-flex items-center justify-center rounded-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-black dark:text-white text-[15px] font-semibold no-underline hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors" style={{ height: mobile ? 48 : 40, padding: '0 20px', fontFamily: FONT, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>Contact sales</Link>
        </div>
      </div>
    </Reveal>
  )
}

/* ─── Page ─── */

export function EnterpriseClient() {
  const { mobile } = useScreen()
  const px = mobile ? 20 : 46

  return (
    <div className="bg-white dark:bg-[#09090B] text-black dark:text-white" style={{ overflow: 'hidden' }}>
      <Nav />

      <main style={{ maxWidth: 1440, margin: '0 auto', width: '100%' }}>
        <Hero />
        <IntroSection />
        <FeatureCards />

        <Divider />
        <DemoSection num="01" heading={<>Track what<br />matters</>} description="Group polls into monitors. Track sentiment shifts across related topics in one view." mobile={mobile} px={px} subs={{ left: [['1.1', 'Monitors'], ['1.3', 'Sentiment Trends']], right: [['1.2', 'Tracked Polls'], ['1.4', 'Platforms']] }} mockup={<MonitorSnippet />} />

        <Divider />
        <DemoSection num="02" heading={<>Hear what people<br />actually think</>} description="Every voice from X, Reddit, and Hacker News. Classified by stance, sorted by relevance." mobile={mobile} px={px} subs={{ left: [['2.1', 'Voice Feed'], ['2.3', 'Voice Detail']], right: [['2.2', 'Stance Filters'], ['2.4', 'Engagement']] }} mockup={<VoicesSnippet />} />

        <Divider />
        <DemoSection num="03" heading={<>AI that reads<br />between the lines</>} description="Synthesized briefs, key themes, and risk assessments. Hundreds of voices distilled into what matters." mobile={mobile} px={px} subs={{ left: [['3.1', 'Intelligence Brief'], ['3.3', 'Risk Assessment']], right: [['3.2', 'Key Themes']] }} mockup={<InsightsSnippet />} />

        <Divider />
        <DemoSection num="04" heading={<>Know the moment<br />sentiment shifts</>} description="Velocity spikes, polarization events, volume surges. Surfaced the moment they happen." mobile={mobile} px={px} subs={{ left: [['4.1', 'Alert Events'], ['4.3', 'Real-Time Triggers']], right: [['4.2', 'Rules']] }} mockup={<AlertsSnippet />} />

        <Divider />
        <DemoSection num="05" heading={<>Your data,<br />your way</>} description="CSV, JSON, and PDF exports. REST API for everything. Scheduled reports on autopilot." mobile={mobile} px={px} subs={{ left: [['5.1', 'Export'], ['5.3', 'Reports']], right: [['5.2', 'API Access']] }} mockup={<ExportSnippet />} />

        <Divider />
        <SignalSection />
        <StatsSection />
        <CTASection />
      </main>
    </div>
  )
}
