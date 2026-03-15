import { NextResponse } from 'next/server'
import { db, searchFreelancers } from '@freelancehub/database'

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

  // Validate sort param — fallback to newest for unknown values (including rating_desc, Phase 6)
  const validSort = sort === 'rate_asc' || sort === 'rate_desc' ? sort : 'newest'

  // Validate availability param
  const validAvailability =
    availability === 'available' || availability === 'not_available'
      ? availability
      : 'all'

  try {
    const result = await searchFreelancers(db, {
      query: q,
      skills,
      availability: validAvailability,
      rateMin: rateMin ? parseInt(rateMin, 10) : null,
      rateMax: rateMax ? parseInt(rateMax, 10) : null,
      sort: validSort,
      page,
      limit,
    })

    return NextResponse.json({
      freelancers: result.data,
      total: result.total,
      page,
      limit,
      hasMore: result.hasMore,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
