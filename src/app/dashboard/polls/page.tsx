import { getPolls, getMonitors } from '@/lib/dashboard/queries'
import { PollsClient } from './polls-client'

export const dynamic = 'force-dynamic'

export default async function PollsPage() {
  const [polls, monitors] = await Promise.all([getPolls(), getMonitors()])
  return <PollsClient initialPolls={polls} monitors={monitors} />
}
