'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface ExpandableProps {
  label: string
  children: React.ReactNode
}

export function Expandable({ label, children }: ExpandableProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-b border-[#E4E4E7]">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-4 text-left
                   text-base text-[#3F3F46] hover:text-[#18181B] transition-colors cursor-pointer"
      >
        <span className="font-mono text-sm">{label}</span>
        <span className="text-[#A1A1AA] text-lg font-light">
          {open ? '−' : '+'}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="pb-5 text-[#71717A] leading-relaxed text-[15px]">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
