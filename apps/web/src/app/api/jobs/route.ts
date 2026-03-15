import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { JobListing } from '@freelancehub/database'

interface JobWithCompany extends JobListing {
  company_name: string
  company_logo_url: string | null
  screening_questions_count: number
}

export async function GET(request: Request) {
  const supabase = await createClient()

  const url = new URL(request.url)
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10))
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)))
  const offset = (page - 1) * limit

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobsQuery = supabase.from('job_listings') as any
  const { data, error, count } = await jobsQuery
    .select(`
      *,
      company_profiles!inner(company_name, logo_url, slug),
      screening_questions(count)
    `, { count: 'exact' })
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .range(offset, offset + limit - 1) as {
      data: (JobListing & {
        company_profiles: { company_name: string; logo_url: string | null; slug: string }
        screening_questions: { count: number }[]
      })[] | null
      error: { message: string } | null
      count: number | null
    }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const total = count ?? 0
  const jobs: JobWithCompany[] = (data ?? []).map(job => ({
    ...job,
    company_name: job.company_profiles.company_name,
    company_logo_url: job.company_profiles.logo_url,
    company_slug: job.company_profiles.slug,
    screening_questions_count: job.screening_questions?.[0]?.count ?? 0,
    // Remove nested objects from response
    company_profiles: undefined as unknown as never,
    screening_questions: undefined as unknown as never,
  }))

  return NextResponse.json({
    jobs,
    pagination: {
      total,
      page,
      limit,
      hasMore: offset + limit < total,
    },
  })
}
