'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Radar,
  BarChart3,
  TrendingUp,
  Bell,
  FileDown,
  Key,
  Settings,
} from 'lucide-react'
import { UserButton } from '@clerk/nextjs'

const NAV = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Monitors', href: '/dashboard/monitors', icon: Radar },
  { label: 'All Polls', href: '/dashboard/polls', icon: BarChart3 },
  { label: 'Analytics', href: '/dashboard/analytics', icon: TrendingUp },
  { label: 'Alerts', href: '/dashboard/alerts', icon: Bell, badge: 3 },
]

const TOOLS = [
  { label: 'Export', href: '/dashboard/export', icon: FileDown },
  { label: 'API Keys', href: '/dashboard/api', icon: Key },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
]

const MONITORS = [
  { label: 'Digital Transformation', href: '/dashboard/monitors/mon-001', sentiment: 62, color: '#10b981' },
  { label: 'MITAI Sentiment', href: '/dashboard/monitors/mon-002', sentiment: 58, color: '#f59e0b' },
  { label: 'Public Trust', href: '/dashboard/monitors/mon-003', sentiment: 44, color: '#ef4444' },
]

interface Props {
  orgName: string
  orgInitial: string
}

export function DashboardSidebar({ orgName, orgInitial }: Props) {
  const pathname = usePathname()

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-r border-[#e5e7eb] bg-[#fafafa]">
      {/* Workspace header */}
      <div className="flex items-center gap-2.5 px-4 py-3.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600">
          <span className="text-[11px] font-bold text-white">{orgInitial}</span>
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-[#111827]">{orgName.split('(')[0]?.trim()}</div>
          <div className="text-[11px] text-[#9ca3af]">Enterprise</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 pt-1">
        <div className="mb-1 px-2.5 pt-3 pb-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Dashboard</span>
        </div>
        {NAV.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                active
                  ? 'bg-[#f3f4f6] font-medium text-[#111827]'
                  : 'text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#111827] px-1.5 text-[10px] font-medium text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}

        <div className="mb-1 px-2.5 pt-5 pb-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Tools</span>
        </div>
        {TOOLS.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                active
                  ? 'bg-[#f3f4f6] font-medium text-[#111827]'
                  : 'text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}

        {/* Monitors section */}
        <div className="mb-1 px-2.5 pt-5 pb-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Monitors</span>
        </div>
        {MONITORS.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] transition-colors"
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: m.color }} />
            <span className="flex-1 truncate">{m.label}</span>
            <span className="tabular-nums text-[11px] text-[#9ca3af]">{m.sentiment}</span>
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-[#e5e7eb] px-3 py-3">
        <div className="flex items-center gap-2.5">
          <UserButton
            appearance={{
              elements: { avatarBox: 'h-7 w-7' },
            }}
          />
          <div className="min-w-0">
            <div className="text-[11px] text-[#9ca3af]">Enterprise Plan</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
