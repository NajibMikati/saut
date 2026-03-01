'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Radar,
  BarChart3,
  TrendingUp,
  Bell,
  FileDown,
  Key,
  Settings,
  Search,
} from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'

const PAGES = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard, group: 'Pages' },
  { label: 'Monitors', href: '/dashboard/monitors', icon: Radar, group: 'Pages' },
  { label: 'All Polls', href: '/dashboard/polls', icon: BarChart3, group: 'Pages' },
  { label: 'Analytics', href: '/dashboard/analytics', icon: TrendingUp, group: 'Pages' },
  { label: 'Alerts', href: '/dashboard/alerts', icon: Bell, group: 'Pages' },
  { label: 'Export', href: '/dashboard/export', icon: FileDown, group: 'Tools' },
  { label: 'API Keys', href: '/dashboard/api', icon: Key, group: 'Tools' },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings, group: 'Tools' },
]

const POLLS = [
  { label: "Is MITAI effective at driving Lebanon's digital transformation?", href: '/dashboard/polls' },
  { label: 'Should Lebanon fast-track digital ID implementation?', href: '/dashboard/polls' },
  { label: 'Do you trust Lebanese public institutions in 2026?', href: '/dashboard/polls' },
  { label: 'Is the Sofrecom-MITAI partnership good for Lebanon?', href: '/dashboard/polls' },
]

const MONITORS = [
  { label: "Public confidence in Lebanon's digital transformation", href: '/dashboard/monitors/mon-001' },
  { label: 'Sentiment toward MITAI initiatives', href: '/dashboard/monitors/mon-002' },
  { label: 'Trust in Lebanese public institutions', href: '/dashboard/monitors/mon-003' },
]

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function navigate(href: string) {
    setOpen(false)
    router.push(href)
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages, polls, monitors..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Pages">
          {PAGES.filter((p) => p.group === 'Pages').map((page) => (
            <CommandItem key={page.href} onSelect={() => navigate(page.href)}>
              <page.icon className="mr-2 h-4 w-4" />
              {page.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Tools">
          {PAGES.filter((p) => p.group === 'Tools').map((page) => (
            <CommandItem key={page.href} onSelect={() => navigate(page.href)}>
              <page.icon className="mr-2 h-4 w-4" />
              {page.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Monitors">
          {MONITORS.map((m) => (
            <CommandItem key={m.href} onSelect={() => navigate(m.href)}>
              <Radar className="mr-2 h-4 w-4" />
              {m.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Polls">
          {POLLS.map((p, i) => (
            <CommandItem key={i} onSelect={() => navigate(p.href)}>
              <Search className="mr-2 h-4 w-4" />
              {p.label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
