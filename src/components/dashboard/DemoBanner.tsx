import Link from 'next/link'

// Thin banner that sits at the very top of the dashboard chrome for
// unauthenticated visitors. Makes it obvious they're looking at a
// demo workspace while keeping the product surface intact, and gives
// them one click to request real access.
export function DemoBanner() {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-2 border-b border-blue-100 bg-blue-50/60 text-[12px]">
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-blue-600 border border-blue-100">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Demo
        </span>
        <span className="truncate text-gray-600">
          You're viewing a demo workspace populated with sample data — explore freely.
        </span>
      </div>
      <Link
        href="https://www.saut.app/enterprise/contact"
        className="shrink-0 inline-flex items-center gap-1 rounded-full bg-gray-900 text-white px-3 py-1 text-[11px] font-medium no-underline hover:opacity-90 transition-opacity"
      >
        Get access
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
        </svg>
      </Link>
    </div>
  )
}
