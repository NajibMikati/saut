import type { Workspace, Monitor, Alert, AlertEvent, WorkspaceTopic } from '@/types/enterprise'
import { createServiceClient } from './supabase/server'
import { MOCK_WORKSPACE, MOCK_MONITORS, MOCK_ALERTS, MOCK_ALERT_EVENTS, MOCK_TOPICS } from './mock-enterprise-data'

async function tableExists(table: string): Promise<boolean> {
  try {
    const supabase = createServiceClient()
    const { error } = await supabase.from(table).select('id').limit(1)
    return !error
  } catch {
    return false
  }
}

// ── Workspace ──

export async function getWorkspace(userId: string): Promise<Workspace | null> {
  if (!(await tableExists('workspaces'))) {
    return userId ? MOCK_WORKSPACE : null
  }
  const supabase = createServiceClient()
  const { data } = await supabase.from('workspaces').select('*').eq('user_id', userId).single()
  return (data as Workspace) ?? null
}

export async function getWorkspaceByOrg(clerkOrgId: string): Promise<Workspace | null> {
  if (!(await tableExists('workspaces'))) return MOCK_WORKSPACE
  const supabase = createServiceClient()
  const { data } = await supabase.from('workspaces').select('*').eq('clerk_org_id', clerkOrgId).single()
  return (data as Workspace) ?? null
}

export async function createWorkspace(ws: Omit<Workspace, 'id' | 'created_at'>): Promise<Workspace> {
  if (!(await tableExists('workspaces'))) return MOCK_WORKSPACE
  const supabase = createServiceClient()
  const { data, error } = await supabase.from('workspaces').insert(ws).select().single()
  if (error) throw new Error(`Failed to create workspace: ${error.message}`)
  return data as Workspace
}

// ── Topics ──

export async function getWorkspaceTopics(workspaceId: string): Promise<WorkspaceTopic[]> {
  if (!(await tableExists('workspace_topics'))) return MOCK_TOPICS
  const supabase = createServiceClient()
  const { data } = await supabase.from('workspace_topics').select('*').eq('workspace_id', workspaceId)
  return (data as WorkspaceTopic[]) ?? []
}

export async function addWorkspaceTopics(workspaceId: string, topics: { topic: string; is_custom: boolean }[]): Promise<void> {
  if (!(await tableExists('workspace_topics'))) return
  const supabase = createServiceClient()
  await supabase.from('workspace_topics').insert(
    topics.map((t) => ({ workspace_id: workspaceId, ...t }))
  )
}

// ── Monitors ──

export async function getMonitors(workspaceId: string): Promise<Monitor[]> {
  if (!(await tableExists('monitors'))) return MOCK_MONITORS
  const supabase = createServiceClient()
  const { data } = await supabase.from('monitors').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false })
  return (data as Monitor[]) ?? []
}

export async function getMonitor(monitorId: string): Promise<Monitor | null> {
  if (!(await tableExists('monitors'))) {
    return MOCK_MONITORS.find((m) => m.id === monitorId) ?? null
  }
  const supabase = createServiceClient()
  const { data } = await supabase.from('monitors').select('*').eq('id', monitorId).single()
  return (data as Monitor) ?? null
}

export async function createMonitor(monitor: Omit<Monitor, 'id' | 'created_at'>): Promise<Monitor> {
  if (!(await tableExists('monitors'))) return MOCK_MONITORS[0]!
  const supabase = createServiceClient()
  const { data, error } = await supabase.from('monitors').insert(monitor).select().single()
  if (error) throw new Error(`Failed to create monitor: ${error.message}`)
  return data as Monitor
}

export async function updateMonitor(monitorId: string, fields: Partial<Monitor>): Promise<void> {
  if (!(await tableExists('monitors'))) return
  const supabase = createServiceClient()
  await supabase.from('monitors').update(fields).eq('id', monitorId)
}

export async function deleteMonitor(monitorId: string): Promise<void> {
  if (!(await tableExists('monitors'))) return
  const supabase = createServiceClient()
  await supabase.from('monitors').delete().eq('id', monitorId)
}

// ── Alerts ──

export async function getAlerts(workspaceId: string): Promise<Alert[]> {
  if (!(await tableExists('alerts'))) return MOCK_ALERTS
  const supabase = createServiceClient()
  const { data } = await supabase.from('alerts').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false })
  return (data as Alert[]) ?? []
}

export async function createAlert(alert: Omit<Alert, 'id' | 'created_at'>): Promise<Alert> {
  if (!(await tableExists('alerts'))) return MOCK_ALERTS[0]!
  const supabase = createServiceClient()
  const { data, error } = await supabase.from('alerts').insert(alert).select().single()
  if (error) throw new Error(`Failed to create alert: ${error.message}`)
  return data as Alert
}

export async function getAlertEvents(workspaceId: string): Promise<AlertEvent[]> {
  if (!(await tableExists('alert_events'))) return MOCK_ALERT_EVENTS
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('alert_events')
    .select('*, alerts!inner(workspace_id)')
    .eq('alerts.workspace_id', workspaceId)
    .order('triggered_at', { ascending: false })
    .limit(50)
  return (data as AlertEvent[]) ?? []
}

// ── Enterprise Watchlist ──

export async function getEnterpriseWatchlist(workspaceId: string): Promise<string[]> {
  if (!(await tableExists('enterprise_watchlist'))) return []
  const supabase = createServiceClient()
  const { data } = await supabase.from('enterprise_watchlist').select('poll_id').eq('workspace_id', workspaceId)
  return (data ?? []).map((r: { poll_id: string }) => r.poll_id)
}

export async function addToEnterpriseWatchlist(workspaceId: string, pollId: string): Promise<void> {
  if (!(await tableExists('enterprise_watchlist'))) return
  const supabase = createServiceClient()
  await supabase.from('enterprise_watchlist').upsert(
    { workspace_id: workspaceId, poll_id: pollId },
    { onConflict: 'workspace_id,poll_id' }
  )
}

export async function removeFromEnterpriseWatchlist(workspaceId: string, pollId: string): Promise<void> {
  if (!(await tableExists('enterprise_watchlist'))) return
  const supabase = createServiceClient()
  await supabase.from('enterprise_watchlist').delete().eq('workspace_id', workspaceId).eq('poll_id', pollId)
}
