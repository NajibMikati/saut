import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getTier } from '@/lib/auth'
import { CreatePollClient } from './client'

export default async function CreatePage(): Promise<React.ReactElement> {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const tier = await getTier()
  if (tier === 'free') redirect('/account')

  return <CreatePollClient userId={userId} />
}
