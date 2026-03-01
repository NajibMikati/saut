import { getAlertEvents, getAlertRules, getMonitors } from '@/lib/dashboard/queries'
import { AlertsClient } from './alerts-client'

export const dynamic = 'force-dynamic'

export default async function AlertsPage() {
  let events: Awaited<ReturnType<typeof getAlertEvents>> = []
  let rules: Awaited<ReturnType<typeof getAlertRules>> = []
  let monitors: Awaited<ReturnType<typeof getMonitors>> = []
  try { ;[events, rules, monitors] = await Promise.all([getAlertEvents(), getAlertRules(), getMonitors()]) } catch { /* */ }

  const monitorNames = monitors.map((m) => m.title)

  return <AlertsClient events={events} rules={rules} monitorNames={monitorNames} />
}
