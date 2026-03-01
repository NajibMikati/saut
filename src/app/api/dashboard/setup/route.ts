import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { orgName, domain, country, secondaryRegions, seedMITAI } = body as {
    orgName: string
    domain: string
    country: string
    secondaryRegions?: string[]
    seedMITAI?: boolean
  }

  const supabase = createServiceClient()

  // Check if workspace already exists
  const { data: existing } = await supabase
    .from('workspaces')
    .select('id')
    .eq('user_id', userId)
    .single()

  if (existing) {
    if (seedMITAI) {
      await supabase.rpc('seed_mitai_monitors', { ws_id: existing.id })
    }
    return Response.json({ workspace: existing, seeded: !!seedMITAI })
  }

  // Create workspace
  const { data: workspace, error } = await supabase
    .from('workspaces')
    .insert({
      user_id: userId,
      org_name: orgName,
      domain: domain || 'government',
      country: country || 'Lebanon',
      secondary_regions: secondaryRegions ?? [],
      tier: 'enterprise',
    })
    .select()
    .single()

  if (error) {
    return Response.json({ error: error.message }, { status: 400 })
  }

  // Seed MITAI monitors if requested
  if (seedMITAI) {
    await supabase.rpc('seed_mitai_monitors', { ws_id: workspace.id })
  }

  return Response.json({ workspace, seeded: !!seedMITAI })
}
