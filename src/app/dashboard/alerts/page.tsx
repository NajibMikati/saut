import { getAlertEvents, getAlertRules } from '@/lib/dashboard/queries'
import { AlertsClient } from './alerts-client'

export const dynamic = 'force-dynamic'

export default async function AlertsPage() {
  const [events, rules] = await Promise.all([getAlertEvents(), getAlertRules()])
  return <AlertsClient events={events} rules={rules} />
}
