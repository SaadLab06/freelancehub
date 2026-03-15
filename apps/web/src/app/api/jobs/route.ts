import { NextResponse } from 'next/server'
import { db, getPublishedJobs } from '@freelancehub/database'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10))
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)))

  const result = await getPublishedJobs(db, { page, limit })

  return NextResponse.json({
    jobs: result.data,
    pagination: {
      total: result.total,
      page,
      limit,
      hasMore: result.hasMore,
    },
  })
}
