'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

const FONT = "Geist, system-ui, -apple-system, sans-serif"

export function ContactSalesForm() {
  const [form, setForm] = useState({ name: '', email: '', company: '', role: '', message: '' })
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('sending')
    try {
      const res = await fetch('/api/enterprise/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error()
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  function update(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090B]" style={{ fontFamily: FONT }}>
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-xl border-b border-gray-200/60 dark:border-white/[0.06]">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between h-14 px-6">
          <Link href="/" className="shrink-0 flex items-center">
            <Logo variant="full" />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-[14px] text-gray-500 dark:text-gray-400 no-underline hover:text-gray-900 dark:hover:text-white transition-colors"
              style={{ fontFamily: FONT }}
            >
              Sentiment
            </Link>
            <span className="text-gray-300 dark:text-gray-600">|</span>
            <Link
              href="/enterprise"
              className="text-[14px] text-gray-500 dark:text-gray-400 no-underline hover:text-gray-900 dark:hover:text-white transition-colors"
              style={{ fontFamily: FONT }}
            >
              ← Back to Enterprise
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[540px] mx-auto px-6 pt-32 pb-20">
        {status === 'sent' ? (
          <div className="text-center py-20">
            <h1 className="text-[28px] font-semibold text-[#242627] dark:text-white tracking-[-0.5px]" style={{ fontFamily: FONT }}>
              Thank you
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[rgba(36,38,39,0.6)] dark:text-gray-400" style={{ fontFamily: FONT }}>
              We will be in touch within one business day.
            </p>
            <Link
              href="/enterprise"
              className="inline-block mt-8 text-[14px] font-medium text-[#242627] dark:text-white no-underline hover:opacity-70 transition-opacity"
              style={{ fontFamily: FONT }}
            >
              ← Back to Enterprise
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-[28px] font-semibold text-[#242627] dark:text-white tracking-[-0.5px]" style={{ fontFamily: FONT }}>
              Contact Sales
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[rgba(36,38,39,0.6)] dark:text-gray-400 mb-10" style={{ fontFamily: FONT }}>
              Tell us about your organization and how Saut can help. A member of our team will respond within one business day.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <Field label="Name" required>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => update('name', e.target.value)}
                  placeholder="Your full name"
                  className="form-input"
                />
              </Field>

              <Field label="Work Email" required>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={e => update('email', e.target.value)}
                  placeholder="you@company.com"
                  className="form-input"
                />
              </Field>

              <Field label="Company" required>
                <input
                  type="text"
                  required
                  value={form.company}
                  onChange={e => update('company', e.target.value)}
                  placeholder="Company name"
                  className="form-input"
                />
              </Field>

              <Field label="Role / Title">
                <input
                  type="text"
                  value={form.role}
                  onChange={e => update('role', e.target.value)}
                  placeholder="e.g. Head of Communications"
                  className="form-input"
                />
              </Field>

              <Field label="Message">
                <textarea
                  value={form.message}
                  onChange={e => update('message', e.target.value)}
                  placeholder="Tell us about your use case, team size, or any questions you have."
                  rows={4}
                  className="form-input resize-none"
                />
              </Field>

              {status === 'error' && (
                <p className="text-[13px] text-red-500">Something went wrong. Please try again or email sales@saut.app directly.</p>
              )}

              <button
                type="submit"
                disabled={status === 'sending'}
                className="w-full h-11 rounded-lg bg-[#242627] dark:bg-white text-white dark:text-[#242627] text-[14px] font-semibold border-none cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontFamily: FONT }}
              >
                {status === 'sending' ? 'Sending…' : 'Submit'}
              </button>
            </form>

            <p className="mt-8 text-center text-[13px] text-[rgba(36,38,39,0.45)] dark:text-gray-500" style={{ fontFamily: FONT }}>
              Or email us directly at{' '}
              <a href="mailto:sales@saut.app" className="text-[#242627] dark:text-gray-300 no-underline hover:opacity-70 transition-opacity">
                sales@saut.app
              </a>
            </p>
          </>
        )}
      </main>

      <style jsx global>{`
        .form-input {
          display: block;
          width: 100%;
          padding: 10px 14px;
          font-size: 14px;
          font-family: ${FONT};
          color: #242627;
          background: #FFFFFF;
          border: 1px solid rgba(36,38,39,0.15);
          border-radius: 8px;
          outline: none;
          transition: border-color 0.15s;
          box-sizing: border-box;
        }
        .form-input::placeholder {
          color: rgba(36,38,39,0.35);
        }
        .form-input:focus {
          border-color: rgba(36,38,39,0.4);
        }
        @media (prefers-color-scheme: dark) {
          .form-input {
            background: rgba(255,255,255,0.04);
            border-color: rgba(255,255,255,0.1);
            color: #FFFFFF;
          }
          .form-input::placeholder {
            color: rgba(255,255,255,0.25);
          }
          .form-input:focus {
            border-color: rgba(255,255,255,0.25);
          }
        }
      `}</style>
    </div>
  )
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[13px] font-medium text-[#242627] dark:text-gray-300 mb-1.5" style={{ fontFamily: FONT }}>
        {label}
        {required && <span className="text-[rgba(36,38,39,0.35)] dark:text-gray-600 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}
