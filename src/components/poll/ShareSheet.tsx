'use client'

/**
 * Share modal with platform-correct entrance/exit animations.
 *
 * Mobile (< lg): bottom-sheet pattern. Slides up from off-screen,
 *   springs into position, slides back down on exit. Spring config
 *   matches Apple's bottom-sheet feel — moderately damped so it
 *   "lands" without bouncing.
 *
 * Desktop (>= lg): centered modal. Scales from 96% to 100% with a
 *   subtle opacity fade. Exit reverses the scale + fade. NO y-translate
 *   on exit — that's what made the old version look like the modal
 *   was sliding off into nowhere (it was anchored to the centre via
 *   transform; pushing it 100% of its own height down looked weird).
 *
 * Backdrop fade timing matches each variant's own transform timing
 * so the page-darkening doesn't run ahead of (or behind) the sheet.
 */

import { AnimatePresence, motion } from 'framer-motion'
import { Link2, ImageDown } from 'lucide-react'
import { SiX } from 'react-icons/si'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'
import { useEffect, useState } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  category: string
  topic: string
  leadingName: string
  leadingPercentage: number
  hasVoted: boolean
  selectedOption: string | null
  copied: boolean
  onCopy: () => void
  pollUrl: string
  pollId: string
  pollTopic: string
  shareText: string
}

/* Tailwind's lg breakpoint (1024px) is the boundary we use elsewhere
 * on the page (e.g. the side rail collapses at lg). Match it here so
 * the modal/sheet flip happens at the same width as the layout flip,
 * preventing the awkward in-between state where layout looks desktop
 * but modal looks mobile (or vice versa). */
function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const update = () => setIsDesktop(mq.matches)
    update()
    if (mq.addEventListener) mq.addEventListener('change', update)
    else mq.addListener(update)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', update)
      else mq.removeListener(update)
    }
  }, [])
  return isDesktop
}

export function ShareSheet(props: Props) {
  const isDesktop = useIsDesktop()
  return isDesktop ? <ShareModalDesktop {...props} /> : <ShareSheetMobile {...props} />
}

/* Shared header + button grid so the two variants stay visually
 * identical and only the wrapping container's animation differs. */
function ShareBody({
  category, topic, leadingName, leadingPercentage,
  hasVoted, selectedOption, copied, onCopy,
  pollUrl, pollId, pollTopic, shareText,
}: Omit<Props, 'open' | 'onClose'>) {
  const buttons: { l: string; i: React.ReactNode; fn: () => void }[] = [
    {
      l: copied ? 'Copied!' : 'Link',
      i: <Link2 className="w-5 h-5" />,
      fn: onCopy,
    },
    {
      l: 'Image',
      i: <ImageDown className="w-5 h-5" />,
      fn: () => window.open(`/api/og/${pollId}`, '_blank'),
    },
    {
      l: 'WhatsApp',
      i: <FaWhatsapp className="w-5 h-5" />,
      fn: () => window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + pollUrl)}`, '_blank'),
    },
    {
      l: 'Stories',
      i: <FaInstagram className="w-5 h-5" />,
      fn: () => {
        if (typeof navigator !== 'undefined' && navigator.share) {
          navigator.share({ title: pollTopic, url: pollUrl })
        } else {
          window.open(`/api/og/${pollId}`, '_blank')
        }
      },
    },
    {
      l: 'X',
      i: <SiX className="w-[18px] h-[18px]" />,
      fn: () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(pollUrl)}`, '_blank'),
    },
  ]

  return (
    <>
      <div className="px-6 pt-3 pb-4">
        <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">{category}</p>
        <p className="text-base font-medium text-text mt-1 leading-snug">{topic}</p>
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-3xl font-semibold text-text">{leadingPercentage}%</span>
          <span className="text-sm text-text-tertiary">&ldquo;{leadingName}&rdquo;</span>
        </div>
        {hasVoted && selectedOption && (
          <p className="text-xs text-text-secondary mt-1">You voted: &ldquo;{selectedOption}&rdquo;</p>
        )}
      </div>
      <div className="border-t border-border" />
      <div className="px-6 py-5">
        <p className="text-sm text-text-tertiary text-center mb-5">Share</p>
        <div className="flex justify-between max-w-xs mx-auto">
          {buttons.map((btn) => (
            <button
              key={btn.l}
              onClick={btn.fn}
              className={`
                flex flex-col items-center gap-2 group cursor-pointer
                transition-transform duration-150 ease-out active:scale-[0.94]
              `}
            >
              <div className="w-12 h-12 rounded-2xl bg-bg-tertiary/50 hover:bg-bg-tertiary flex items-center justify-center text-text transition-colors duration-150">
                {btn.i}
              </div>
              <span className="text-[11px] text-text-tertiary">{btn.l}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function ShareSheetMobile(props: Props) {
  const { open, onClose, ...body } = props
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-[100]"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320, mass: 1 }}
            className="fixed bottom-0 left-0 right-0 z-[101] bg-bg border-t border-border rounded-t-2xl pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-bg-tertiary" />
            </div>
            <ShareBody {...body} />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function ShareModalDesktop(props: Props) {
  const { open, onClose, ...body } = props
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-[100]"
          />
          <motion.div
            /* Centered via flex parent, NOT translate. Avoids the
             * conflict between Tailwind `-translate-x-1/2 -translate-y-1/2`
             * and motion's `transform` writes (motion would otherwise
             * overwrite the centring transform on every frame). */
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-0 z-[101] flex items-center justify-center pointer-events-none"
            style={{ willChange: 'transform, opacity' }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-bg border border-border rounded-2xl w-[420px] max-w-[calc(100vw-32px)] pointer-events-auto shadow-[0_20px_60px_rgba(0,0,0,0.18)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
            >
              <ShareBody {...body} />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
