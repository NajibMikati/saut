import { getAlertEvents, getAlertRules, getMonitors } from '@/lib/dashboard/queries'
import { AlertsClient } from './alerts-client'

export const dynamic = 'force-dynamic'

export default async function AlertsPage() {
  const [events, rules, monitors] = await Promise.all([
    getAlertEvents(),
    getAlertRules(),
    getMonitors(),
  ])

  const monitorNames = monitors.map((m) => m.title)

  return <AlertsClient events={events} rules={rules} monitorNames={monitorNames} />
}
