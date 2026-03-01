import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar'
import { CommandMenu } from '@/components/dashboard/CommandMenu'
import { getWorkspace } from '@/lib/enterprise-store'
import { getMonitors, getPolls } from '@/lib/dashboard/queries'

const ENTERPRISE_EMAIL = 'enterprise@saut.gov.lb'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  if (!user) redirect('/sign-in')

  const isEnterprise =
    user.emailAddresses.some((e) => e.emailAddress === ENTERPRISE_EMAIL) ||
    (user.publicMetadata?.tier as string) === 'enterprise'

  if (!isEnterprise) redirect('/')

  const workspace = await getWorkspace(user.id)

  if (!workspace && !user.emailAddresses.some((e) => e.emailAddress === ENTERPRISE_EMAIL)) {
    redirect('/dashboard/setup')
  }

  const ws = workspace ?? { id: '', org_name: 'SAUT Dashboard', tier: 'enterprise' as const, user_id: '', domain: '', country: '', secondary_regions: [], created_at: '', updated_at: '' }
  const orgInitial = ws.org_name
    .split(/[\s(]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  const [monitors, polls] = await Promise.all([getMonitors(), getPolls()])
  const sidebarMonitors = monitors.map((m) => {
    const mPollIds = m.monitor_polls.map((mp) => mp.poll_id)
    const mPolls = polls.filter((p) => mPollIds.includes(p.id))
    const sentiment = mPolls.length > 0
      ? Math.round(mPolls.reduce((s, p) => s + p.sentiment, 0) / mPolls.length)
      : 50
    return { id: m.id, title: m.title, color: m.color || '#6b7280', sentiment }
  })

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAF9] p-2 pl-0 gap-0" style={{ fontFamily: "'Inter', sans-serif" }}>
      <DashboardSidebar orgName={ws.org_name} orgInitial={orgInitial} monitors={sidebarMonitors} />
      <main className="flex-1 bg-white rounded-[16px] overflow-hidden flex flex-col shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]">
        {children}
      </main>
      <CommandMenu />
    </div>
  )
}
