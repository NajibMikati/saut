import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getTier } from '@/lib/auth'
import { AccountClient } from './client'

export default async function AccountPage(): Promise<React.ReactElement> {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const tier = await getTier()

  return <AccountClient tier={tier} />
}
