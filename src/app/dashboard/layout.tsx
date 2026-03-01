import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar'
import { CommandMenu } from '@/components/dashboard/CommandMenu'
import { getWorkspace } from '@/lib/enterprise-store'
import { MOCK_ENTERPRISE_EMAIL, MOCK_WORKSPACE } from '@/lib/mock-enterprise-data'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  if (!user) redirect('/sign-in')

  const isEnterprise =
    user.emailAddresses.some((e) => e.emailAddress === MOCK_ENTERPRISE_EMAIL) ||
    (user.publicMetadata?.tier as string) === 'enterprise'

  if (!isEnterprise) redirect('/')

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

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAF9] p-2 pl-0 gap-0" style={{ fontFamily: "'Inter', sans-serif" }}>
      <DashboardSidebar orgName={ws.org_name} orgInitial={orgInitial} />
      <main className="flex-1 bg-white rounded-[16px] overflow-hidden flex flex-col shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]">
        {children}
      </main>
      <CommandMenu />
    </div>
  )
}
