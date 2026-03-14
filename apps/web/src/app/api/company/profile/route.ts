import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { CompanyProfile } from '@freelancehub/database'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('company_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single() as { data: CompanyProfile | null, error: { code: string; message: string } | null }

  if (error && error.code !== 'PGRST116') return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ profile: data || null })
}

export async function PUT(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { company_name, siret, industry, description, logo_url } = body as {
    company_name: string
    siret: string
    industry?: string
    description?: string
    logo_url?: string
  }

  // Validate required fields
  if (!company_name || !siret) {
    return NextResponse.json({ error: 'company_name and siret are required' }, { status: 400 })
  }

  // Validate SIRET: exactly 14 digits
  if (!/^\d{14}$/.test(siret)) {
    return NextResponse.json({ error: 'SIRET must be exactly 14 digits' }, { status: 400 })
  }

  // Generate slug from company_name if not exists
  const slug = company_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + user.id.slice(0, 8)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const queryBuilder = supabase.from('company_profiles') as any
  const { data, error } = await queryBuilder
    .upsert({
      user_id: user.id,
      company_name,
      siret,
      industry: industry || null,
      description: description || null,
      logo_url: logo_url || null,
      slug,
      is_profile_complete: !!(company_name && siret),
    }, { onConflict: 'user_id' })
    .select()
    .single() as { data: CompanyProfile | null, error: { message: string } | null }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ profile: data })
}
