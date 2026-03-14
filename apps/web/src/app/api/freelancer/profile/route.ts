import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile } from '@freelancehub/database'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('freelancer_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single() as { data: FreelancerProfile | null, error: { code: string; message: string } | null }

  if (error && error.code !== 'PGRST116') return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ profile: data || null })
}

export async function PUT(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { full_name, skills, hourly_rate, bio, avatar_url, availability } = body as {
    full_name: string
    skills: string[]
    hourly_rate?: number
    bio?: string
    avatar_url?: string
    availability?: string
  }

  // Validate required fields: name + at least 1 skill
  if (!full_name?.trim()) {
    return NextResponse.json({ error: 'full_name is required' }, { status: 400 })
  }
  if (!skills || !Array.isArray(skills) || skills.length === 0) {
    return NextResponse.json({ error: 'At least one skill is required' }, { status: 400 })
  }

  // Generate username from full_name + user id suffix
  const baseUsername = full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const username = `${baseUsername}-${user.id.slice(0, 8)}`

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const queryBuilder = supabase.from('freelancer_profiles') as any
  const { data, error } = await (queryBuilder
    .upsert({
      user_id: user.id,
      full_name: full_name.trim(),
      username,
      country: 'Algeria', // Per user decision: Algeria only in Phase 1
      skills: skills.slice(0, 20), // Max 20 skills
      hourly_rate: hourly_rate ? Number(hourly_rate) : null,
      bio: bio?.trim() || null,
      avatar_url: avatar_url || null,
      availability: availability || 'available',
      is_profile_complete: !!(full_name && skills?.length > 0),
    }, { onConflict: 'user_id' })
    .select()
    .single() as unknown as Promise<{ data: FreelancerProfile | null, error: { message: string } | null }>)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ profile: data })
}
