import { runPipelineForWorkspace, runB2CPipeline } from '@/lib/pipeline/engine'

export const maxDuration = 300

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.PIPELINE_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json().catch(() => ({}))

    // Support mode=b2c to run the B2C pipeline directly
    if (body.mode === 'b2c') {
      const result = await runB2CPipeline()
      return Response.json(result)
    }

    const workspaceId = body.workspaceId || process.env.DEFAULT_WORKSPACE_ID
    if (!workspaceId) return Response.json({ error: 'No workspaceId' }, { status: 400 })
    const result = await runPipelineForWorkspace(workspaceId)
    return Response.json(result)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[Pipeline] Run failed:', msg)
    return Response.json({ error: msg }, { status: 500 })
  }
}
