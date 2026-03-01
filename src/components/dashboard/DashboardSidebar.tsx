'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Radar,
  BarChart3,
  TrendingUp,
  Bell,
  Download,
  Key,
  Settings,
  Search,
} from 'lucide-react'
import { UserButton } from '@clerk/nextjs'

const NAV = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Monitors', href: '/dashboard/monitors', icon: Radar },
  { label: 'All Polls', href: '/dashboard/polls', icon: BarChart3 },
  { label: 'Analytics', href: '/dashboard/analytics', icon: TrendingUp },
  { label: 'Alerts', href: '/dashboard/alerts', icon: Bell, badge: 2 },
]

const TOOLS = [
  { label: 'Export', href: '/dashboard/export', icon: Download },
  { label: 'API', href: '/dashboard/api', icon: Key },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
]

const MONITORS = [
  { label: 'Public Trust', href: '/dashboard/monitors/mon-003', value: 41, color: '#ef4444' },
  { label: 'Economic Recovery', href: '/dashboard/monitors/mon-005', value: 52, color: '#f59e0b' },
  { label: 'Digital Transform.', href: '/dashboard/monitors/mon-001', value: 64, color: '#22c55e' },
  { label: 'Infrastructure', href: '/dashboard/monitors/mon-008', value: 39, color: '#3b82f6' },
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
    <aside className="w-[232px] flex-shrink-0 bg-[#f5f5f4] flex flex-col py-3 text-[13px]">
      {/* Workspace header */}
      <div className="flex items-center gap-2.5 px-4 mb-4">
        <div className="w-7 h-7 rounded-[10px] bg-emerald-700 flex items-center justify-center shadow-sm">
          <span className="text-[10px] font-bold text-white tracking-tight">{orgInitial}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-gray-900 truncate">
            {orgName.split('(')[0]?.trim().split('—')[0]?.trim() ?? orgName}
          </div>
          <div className="text-[10px] text-gray-400 -mt-0.5">Enterprise · Lebanon</div>
        </div>
        <button className="w-6 h-6 rounded-lg hover:bg-white/60 flex items-center justify-center text-gray-400 transition-colors">
          <Search size={14} />
        </button>
      </div>

      {/* Primary navigation */}
      <div className="px-2 space-y-0.5">
        {NAV.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] transition-all duration-100 ${
                active
                  ? 'bg-white text-gray-900 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]'
                  : 'text-gray-500 hover:bg-white/50 hover:text-gray-700'
              }`}
            >
              <item.icon
                size={15}
                strokeWidth={active ? 2 : 1.5}
                className={active ? 'text-gray-700' : 'text-gray-400'}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] font-semibold bg-red-500 text-white w-[18px] h-[18px] rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </div>

      {/* Tools */}
      <div className="mt-4 mb-2 px-4">
        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
          Tools
        </div>
      </div>
      <div className="px-2 space-y-0.5">
        {TOOLS.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-[7px] rounded-[10px] text-[13px] transition-all duration-100 ${
                active
                  ? 'bg-white text-gray-900 font-medium shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]'
                  : 'text-gray-500 hover:bg-white/50 hover:text-gray-700'
              }`}
            >
              <item.icon
                size={15}
                strokeWidth={active ? 2 : 1.5}
                className={active ? 'text-gray-700' : 'text-gray-400'}
              />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>

      {/* Monitors */}
      <div className="mt-4 mb-2 px-4">
        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">
          Monitors
        </div>
      </div>
      <div className="px-2 space-y-0.5">
        {MONITORS.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="flex items-center gap-2.5 px-3 py-[5px] rounded-[10px] text-[12px] text-gray-500 hover:bg-white/50 transition-all cursor-pointer"
          >
            <span
              className="w-[7px] h-[7px] rounded-full flex-shrink-0"
              style={{ background: m.color }}
            />
            <span className="flex-1 truncate">{m.label}</span>
            <span className="text-[11px] font-mono tabular-nums text-gray-400">{m.value}</span>
          </Link>
        ))}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* User */}
      <div className="px-4 pt-2 border-t border-gray-200/50 mt-2 flex items-center gap-2.5">
        <UserButton appearance={{ elements: { avatarBox: 'w-6 h-6' } }} />
        <span className="text-[12px] text-gray-500 truncate">Enterprise Plan</span>
      </div>
    </aside>
  )
}
