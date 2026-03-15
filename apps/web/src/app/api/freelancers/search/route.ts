import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const q = url.searchParams.get('q') ?? ''
  const skillsParam = url.searchParams.get('skills') ?? ''
  const availability = url.searchParams.get('availability') ?? 'all'
  const rateMin = url.searchParams.get('rate_min')
  const rateMax = url.searchParams.get('rate_max')
  const sort = url.searchParams.get('sort') ?? 'newest'
  const page = parseInt(url.searchParams.get('page') ?? '1', 10)
  const limit = parseInt(url.searchParams.get('limit') ?? '20', 10)

  const skills = skillsParam ? skillsParam.split(',').filter(Boolean) : []

  const supabase = await createClient()

  // CRITICAL: Always filter is_kyc_verified = true AND is_profile_complete = true
  // Per SRCH-03: unverified freelancers are invisible in all search results
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profileQuery = supabase.from('freelancer_profiles') as any

  let query = profileQuery
    .select(`
      id,
      user_id,
      full_name,
      username,
      country,
      skills,
      hourly_rate,
      bio,
      avatar_url,
      availability,
      is_kyc_verified,
      is_profile_complete,
      created_at
    `)
    .eq('is_kyc_verified', true)
    .eq('is_profile_complete', true)
    .range((page - 1) * limit, page * limit - 1)

  // Text search: ILIKE on full_name and bio
  if (q) {
    query = query.or(`full_name.ilike.%${q}%,bio.ilike.%${q}%`)
  }

  // Skills filter: AND match — freelancer must have ALL listed skills
  // Uses @> (array containment) operator via .contains()
  if (skills.length > 0) {
    query = query.contains('skills', skills)
  }

  // Availability filter
  if (availability === 'available') {
    query = query.eq('availability', 'available')
  } else if (availability === 'not_available') {
    query = query.eq('availability', 'not_available')
  }
  // 'all' = no filter

  // Rate range filter
  if (rateMin) {
    query = query.gte('hourly_rate', parseInt(rateMin, 10))
  }
  if (rateMax) {
    query = query.lte('hourly_rate', parseInt(rateMax, 10))
  }

  // Sorting
  // NOTE: Rating sort (sort=rating_desc) will be wired in Phase 6 when the reviews/ratings
  // system is built. Currently returns 0/null for rating. The sort param is accepted but
  // defaults to 'newest' behavior when rating is requested.
  if (sort === 'rate_asc') {
    query = query.order('hourly_rate', { ascending: true, nullsFirst: false })
  } else if (sort === 'rate_desc') {
    query = query.order('hourly_rate', { ascending: false, nullsFirst: false })
  } else {
    // Default: newest first
    query = query.order('created_at', { ascending: false })
  }

  const { data: freelancers, error } = await query as {
    data: {
      id: string
      user_id: string
      full_name: string
      username: string
      country: string
      skills: string[]
      hourly_rate: number | null
      bio: string | null
      avatar_url: string | null
      availability: string
      is_kyc_verified: boolean
      is_profile_complete: boolean
      created_at: string
    }[] | null
    error: { message: string } | null
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Fetch portfolio project counts for each freelancer
  const userIds = (freelancers ?? []).map(f => f.user_id)
  let portfolioCounts: Record<string, number> = {}

  if (userIds.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const portfolioQuery = supabase.from('portfolio_projects') as any
    const { data: portfolioData } = await portfolioQuery
      .select('freelancer_id')
      .in('freelancer_id', userIds) as { data: { freelancer_id: string }[] | null }

    if (portfolioData) {
      portfolioCounts = portfolioData.reduce<Record<string, number>>((acc, row) => {
        acc[row.freelancer_id] = (acc[row.freelancer_id] ?? 0) + 1
        return acc
      }, {})
    }
  }

  const results = (freelancers ?? []).map(f => ({
    id: f.id,
    user_id: f.user_id,
    full_name: f.full_name,
    username: f.username,
    country: f.country,
    skills: f.skills,
    hourly_rate: f.hourly_rate,
    bio: f.bio,
    avatar_url: f.avatar_url,
    availability: f.availability,
    // Phase 6 placeholder: rating will be added when reviews system ships
    rating: null as null,
    portfolio_count: portfolioCounts[f.user_id] ?? 0,
    created_at: f.created_at,
  }))

  return NextResponse.json({
    freelancers: results,
    total: results.length,
    page,
    limit,
    hasMore: results.length === limit,
  })
}
