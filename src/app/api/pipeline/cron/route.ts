import { createServiceClient } from '@/lib/supabase/server'
import { runPipelineForWorkspace } from '@/lib/pipeline/engine'

export const maxDuration = 300

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  const validTokens = [process.env.CRON_SECRET, process.env.PIPELINE_SECRET].filter(Boolean)
  const token = authHeader?.replace('Bearer ', '')
  if (!token || !validTokens.includes(token)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()

    const { data: mitai } = await supabase
      .from('workspaces')
      .select('id,org_name')
      .ilike('org_name', '%MITAI%')
      .single()

    if (!mitai) {
      return Response.json({ error: 'MITAI workspace not found' }, { status: 404 })
    }

    console.log(`[Cron] Running pipeline for ${mitai.org_name} (${mitai.id})`)
    const result = await runPipelineForWorkspace(mitai.id)
    return Response.json({ workspace: mitai.org_name, ...result })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Pipeline] Cron failed:', msg)
    return Response.json({ error: msg }, { status: 500 })
  }
}
