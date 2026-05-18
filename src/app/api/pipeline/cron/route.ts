import { createServiceClient } from '@/lib/supabase/server'
import { runPipelineForWorkspace, runB2CPipeline } from '@/lib/pipeline/engine'
import { reconcilePollFreshness } from '@/lib/pipeline/freshness'

export const maxDuration = 300

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  const validTokens = [process.env.CRON_SECRET, process.env.PIPELINE_SECRET].filter(Boolean)
  const token = authHeader?.replace('Bearer ', '')
  if (!token || !validTokens.includes(token)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const results: Record<string, unknown> = {}

    // 1. B2C pipeline — scrape ALL live public polls
    console.log('[Cron] Running B2C pipeline')
    const b2c = await runB2CPipeline()
    results.b2c = b2c

    // 1b. Reconcile freshness so fresh voices we just inserted
    //     immediately un-hide their polls and any poll that drifted
    //     past the staleness window is hidden.
    try {
      const freshness = await reconcilePollFreshness()
      results.freshness = freshness
      console.log(
        `[Cron] Freshness: hid ${freshness.hidden}, un-hid ${freshness.unhidden}`
      )
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      console.error('[Cron] Freshness reconcile failed:', msg)
      results.freshness = { error: msg }
    }

    // 2. Workspace pipelines (MITAI, etc.) — gated. MITAI is on-demand only
    //    (warmed manually before demos via /api/pipeline/run-mitai).
    if (process.env.RUN_WORKSPACE_PIPELINES === 'true') {
      const supabase = createServiceClient()
      const { data: mitai } = await supabase
        .from('workspaces')
        .select('id,org_name')
        .ilike('org_name', '%MITAI%')
        .single()

      if (mitai) {
        console.log(`[Cron] Running pipeline for ${mitai.org_name} (${mitai.id})`)
        const wsResult = await runPipelineForWorkspace(mitai.id)
        results.mitai = wsResult
      }
    } else {
      console.log('[Cron] Workspace pipelines disabled (RUN_WORKSPACE_PIPELINES != true)')
    }

    return Response.json(results)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Pipeline] Cron failed:', msg)
    return Response.json({ error: msg }, { status: 500 })
  }
}
