import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'
import { SidebarProvider } from '@/components/ui/sidebar'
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
  const orgInitial = ws.org_name.charAt(0).toUpperCase()

  return (
    <div className="h-screen overflow-hidden bg-background">
      <SidebarProvider>
        <DashboardSidebar orgName={ws.org_name} orgInitial={orgInitial} />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
        <CommandMenu />
      </SidebarProvider>
    </div>
  )
}
