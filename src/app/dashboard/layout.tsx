import { currentUser, clerkClient } from '@clerk/nextjs/server'
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar'
import { CommandMenu } from '@/components/dashboard/CommandMenu'
import { getWorkspace } from '@/lib/enterprise-store'
import { getMonitors, getPolls } from '@/lib/dashboard/queries'
import { ensureSeedData } from '@/lib/dashboard/seed'
import { MOCK_ENTERPRISE_EMAIL, MOCK_WORKSPACE } from '@/lib/mock-enterprise-data'
import { DemoBanner } from '@/components/dashboard/DemoBanner'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // The dashboard is intentionally public so visitors from the
  // enterprise landing page can go through the real product UI
  // populated with mock data. Real enterprise users see their own
  // workspace; everyone else sees the MITAI demo workspace.

  const user = await currentUser()

  let isEnterprise = false
  if (user) {
    let hasOrg = false
    try {
      const client = await clerkClient()
      const memberships = await client.users.getOrganizationMembershipList({ userId: user.id })
      hasOrg = memberships.data.length > 0
    } catch { /* ignore — treat as no org */ }

    isEnterprise =
      user.emailAddresses.some((e) => e.emailAddress === MOCK_ENTERPRISE_EMAIL) ||
      (user.publicMetadata?.tier as string) === 'enterprise' ||
      hasOrg
  }

  // Seed real DB demo data for authenticated enterprise users; for
  // visitors the queries themselves fall back to in-memory demo data.
  if (isEnterprise) {
    try { await ensureSeedData() } catch { /* tables may not exist */ }
  }

  const workspace = user ? await getWorkspace(user.id) : null
  const ws = workspace ?? MOCK_WORKSPACE
  const isDemo = !workspace || !isEnterprise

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
        {isDemo && <DemoBanner />}
        {children}
      </main>
      <CommandMenu />
    </div>
  )
}
