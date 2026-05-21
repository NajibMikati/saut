import { redirect } from 'next/navigation'
import { currentUser, clerkClient } from '@clerk/nextjs/server'
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar'
import { CommandMenu } from '@/components/dashboard/CommandMenu'
import { getWorkspace } from '@/lib/enterprise-store'
import { getMonitors, getPolls } from '@/lib/dashboard/queries'
import { ensureSeedData } from '@/lib/dashboard/seed'
import { MOCK_ENTERPRISE_EMAIL, MOCK_WORKSPACE } from '@/lib/mock-enterprise-data'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Visitors arriving here are usually clicking a marketing surface
  // (the enterprise hero mockup, a footer link, a direct URL). If
  // they aren't signed in or aren't on an enterprise account, the
  // right destination is the enterprise contact / request-access
  // page — NOT the consumer homepage. Dumping them on www.saut.app/
  // makes the enterprise product look broken from the marketing site.
  const ACCESS_GATE_URL = 'https://www.saut.app/enterprise/contact'

  const user = await currentUser()
  if (!user) redirect(ACCESS_GATE_URL)

  let hasOrg = false
  try {
    const client = await clerkClient()
    const memberships = await client.users.getOrganizationMembershipList({ userId: user.id })
    hasOrg = memberships.data.length > 0
  } catch { /* ignore — treat as no org */ }

  const isEnterprise =
    user.emailAddresses.some((e) => e.emailAddress === MOCK_ENTERPRISE_EMAIL) ||
    (user.publicMetadata?.tier as string) === 'enterprise' ||
    hasOrg

  if (!isEnterprise) redirect(ACCESS_GATE_URL)

  // Auto-seed demo data if the DB is empty
  try { await ensureSeedData() } catch { /* tables may not exist */ }

  const workspace = await getWorkspace(user.id)

  if (!workspace && !user.emailAddresses.some((e) => e.emailAddress === MOCK_ENTERPRISE_EMAIL)) {
    redirect('/dashboard/setup')
  }

  const ws = workspace ?? MOCK_WORKSPACE
  const orgInitial = ws.org_name
    .split(/[\s(]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  let sidebarMonitors: { id: string; title: string; color: string; sentiment: number }[] = []
  try {
    const [monitors, polls] = await Promise.all([getMonitors(), getPolls()])
    sidebarMonitors = monitors.map((m) => {
      const mPollIds = m.monitor_polls.map((mp) => mp.poll_id)
      const mPolls = polls.filter((p) => mPollIds.includes(p.id))
      const sentiment = mPolls.length > 0
        ? Math.round(mPolls.reduce((s, p) => s + p.sentiment, 0) / mPolls.length)
        : 50
      return { id: m.id, title: m.title, color: m.color || '#6b7280', sentiment }
    })
  } catch { /* DB tables may not exist yet */ }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAF9] p-2 pl-0 gap-0" style={{ fontFamily: "'Inter', sans-serif" }}>
      <DashboardSidebar orgName={ws.org_name} orgInitial={orgInitial} monitors={sidebarMonitors} />
      <main className="flex-1 min-w-0 bg-white rounded-[16px] overflow-hidden flex flex-col shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]">
        {children}
      </main>
      <CommandMenu />
    </div>
  )
}
