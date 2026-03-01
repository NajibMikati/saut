'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Radar,
  BarChart3,
  TrendingUp,
  Bell,
  Download,
  Key,
  ChevronDown,
  Settings,
  LogOut,
  Search,
} from 'lucide-react'
import { useClerk } from '@clerk/nextjs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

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
]

const MONITORS = [
  { label: 'Institutional Trust', href: '/dashboard/monitors/mon-3', value: 24, color: '#ef4444' },
  { label: 'MITAI & Tech Policy', href: '/dashboard/monitors/mon-2', value: 58, color: '#8b5cf6' },
  { label: 'Digital Government', href: '/dashboard/monitors/mon-1', value: 66, color: '#22c55e' },
]

interface Props {
  orgName: string
  orgInitial: string
}

export function DashboardSidebar({ orgName, orgInitial }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const { signOut } = useClerk()
  const [logoSrc, setLogoSrc] = useState<string | null>(null)

  useEffect(() => {
    setLogoSrc(localStorage.getItem('workspace-logo'))
    const refresh = () => setLogoSrc(localStorage.getItem('workspace-logo'))
    window.addEventListener('storage', refresh)
    window.addEventListener('workspace-logo-changed', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('workspace-logo-changed', refresh)
    }
  }, [])

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  const displayName = orgName.split('(')[0]?.trim().split('—')[0]?.trim() ?? orgName

  return (
    <aside className="w-[232px] flex-shrink-0 flex flex-col py-3 text-[13px]">
      {/* Workspace dropdown */}
      <div className="px-2 mb-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 w-full px-2 py-2 rounded-[10px] hover:bg-stone-100/60 transition-colors cursor-pointer outline-none">
              {logoSrc ? (
                <img src={logoSrc} alt="" className="w-7 h-7 rounded-[10px] object-cover flex-shrink-0 shadow-sm" />
              ) : (
                <div className="w-7 h-7 rounded-[10px] bg-emerald-700 flex items-center justify-center shadow-sm flex-shrink-0">
                  <span className="text-[10px] font-bold text-white tracking-tight">{orgInitial}</span>
                </div>
              )}
              <div className="flex-1 min-w-0 text-left">
                <div className="text-[13px] font-semibold text-gray-900 truncate">{displayName}</div>
                <div className="text-[10px] text-gray-400 -mt-0.5">Enterprise · Lebanon</div>
              </div>
              <ChevronDown size={12} className="text-gray-400 flex-shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            sideOffset={4}
            className="w-[200px] rounded-xl shadow-lg border border-stone-200/60 bg-white p-1"
          >
            <DropdownMenuItem
              className="rounded-lg text-[13px] py-2 px-3 cursor-pointer text-gray-700 focus:bg-stone-50"
              onClick={() => router.push('/dashboard/settings')}
            >
              <Settings size={14} className="mr-2 text-gray-400" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              className="rounded-lg text-[13px] py-2 px-3 cursor-pointer text-red-500 focus:bg-red-50 focus:text-red-600"
              onClick={() => signOut({ redirectUrl: '/' })}
            >
              <LogOut size={14} className="mr-2" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Quick search hint */}
      <div className="px-2 mb-2">
        <button className="flex items-center gap-2 w-full px-3 py-[6px] rounded-[10px] text-[12px] text-gray-400 hover:bg-stone-100/60 transition-colors">
          <Search size={13} />
          <span className="flex-1 text-left">Search…</span>
          <kbd className="text-[10px] font-mono bg-stone-100 rounded px-1.5 py-0.5 text-gray-400 leading-none">⌘K</kbd>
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
                  : 'text-gray-500 hover:bg-stone-100/60 hover:text-gray-700'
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
                  : 'text-gray-500 hover:bg-stone-100/60 hover:text-gray-700'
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
            className="flex items-center gap-2.5 px-3 py-[5px] rounded-[10px] text-[12px] text-gray-500 hover:bg-stone-100/60 transition-all cursor-pointer"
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
    </aside>
  )
}
