import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { db, getCompanyByUserId, upsertCompanyProfile } from '@freelancehub/database'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getCompanyByUserId(db, { userId: user.id })
  return NextResponse.json({ profile: profile ?? null })
}

export async function PUT(request: Request) {
  const user = await getCurrentUser()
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

  try {
    const profile = await upsertCompanyProfile(db, {
      userId: user.id,
      companyName: company_name,
      siret,
      industry: industry ?? null,
      description: description ?? null,
      logoUrl: logo_url ?? null,
    })
    return NextResponse.json({ profile })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
