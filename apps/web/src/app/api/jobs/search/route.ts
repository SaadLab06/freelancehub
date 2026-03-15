import { NextResponse } from 'next/server'
import client from '@/lib/meilisearch/client'
import { db, searchJobsFallback } from '@freelancehub/database'

const INDEX_NAME = 'jobs'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const q = url.searchParams.get('q') ?? ''
  const type = url.searchParams.get('type') ?? ''
  const skillsParam = url.searchParams.get('skills') ?? ''
  const country = url.searchParams.get('country') ?? ''
  const budgetMin = url.searchParams.get('budget_min')
  const budgetMax = url.searchParams.get('budget_max')
  const page = parseInt(url.searchParams.get('page') ?? '1', 10)
  const limit = parseInt(url.searchParams.get('limit') ?? '20', 10)

  const skills = skillsParam ? skillsParam.split(',').filter(Boolean) : []

  // Build Meilisearch filters
  const filters: string[] = []
  if (type && type !== 'all') {
    filters.push(`job_type = "${type}"`)
  }
  if (skills.length > 0) {
    const skillFilters = skills.map(s => `skills = "${s}"`).join(' OR ')
    filters.push(`(${skillFilters})`)
  }
  if (country) {
    filters.push(`country = "${country}"`)
  }

  const filterStr = filters.join(' AND ')

  // Try Meilisearch first
  if (client) {
    try {
      const index = client.index(INDEX_NAME)
      const result = await index.search(q, {
        filter: filterStr || undefined,
        limit,
        offset: (page - 1) * limit,
        sort: ['published_at:desc'],
      })

      return NextResponse.json({
        hits: result.hits,
        totalHits: result.estimatedTotalHits ?? result.hits.length,
        page,
        limit,
      })
    } catch (err) {
      console.warn('[Search] Meilisearch error, falling back to Drizzle:', err)
    }
  }

  // Fallback: Drizzle ILIKE query
  const result = await searchJobsFallback(db, {
    query: q,
    type,
    country,
    budgetMin: budgetMin ? parseInt(budgetMin, 10) : null,
    budgetMax: budgetMax ? parseInt(budgetMax, 10) : null,
    page,
    limit,
  })

  return NextResponse.json({
    hits: result.hits,
    totalHits: result.totalHits,
    page,
    limit,
  })
}
