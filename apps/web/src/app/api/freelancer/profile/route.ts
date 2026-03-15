import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { db, getFreelancerByUserId, upsertFreelancerProfile } from '@freelancehub/database'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getFreelancerByUserId(db, { userId: user.id })
  return NextResponse.json({ profile: profile ?? null })
}

export async function PUT(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { full_name, skills, hourly_rate, bio, avatar_url, availability } = body as {
    full_name: string
    skills: string[]
    hourly_rate?: number
    bio?: string
    avatar_url?: string
    availability?: 'available' | 'not_available'
  }

  // Validate required fields: name + at least 1 skill
  if (!full_name?.trim()) {
    return NextResponse.json({ error: 'full_name is required' }, { status: 400 })
  }
  if (!skills || !Array.isArray(skills) || skills.length === 0) {
    return NextResponse.json({ error: 'At least one skill is required' }, { status: 400 })
  }

  try {
    const profile = await upsertFreelancerProfile(db, {
      userId: user.id,
      fullName: full_name,
      skills,
      hourlyRate: hourly_rate != null ? Number(hourly_rate) : null,
      bio: bio ?? null,
      avatarUrl: avatar_url ?? null,
      availability: availability ?? 'available',
    })
    return NextResponse.json({ profile })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
