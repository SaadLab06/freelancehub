import { NextResponse } from 'next/server'
import client from '@/lib/meilisearch/client'
import { createClient } from '@/lib/supabase/server'
import type { JobListing } from '@freelancehub/database'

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
      console.warn('[Search] Meilisearch error, falling back to Supabase:', err)
    }
  }

  // Fallback: Supabase ILIKE query
  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobsQuery = supabase.from('job_listings') as any
  let query = jobsQuery
    .select(`
      id, title, description, job_type, skills, country, slug,
      budget_amount, hourly_rate_min, hourly_rate_max, monthly_rate,
      published_at,
      company_profiles(company_name, logo_url)
    `)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1)

  if (q) {
    query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`)
  }
  if (type && type !== 'all') {
    query = query.eq('job_type', type)
  }
  if (country) {
    query = query.eq('country', country)
  }
  if (budgetMin) {
    query = query.gte('budget_amount', parseInt(budgetMin, 10))
  }
  if (budgetMax) {
    query = query.lte('budget_amount', parseInt(budgetMax, 10))
  }

  const { data, error } = await query as {
    data: (JobListing & { company_profiles: { company_name: string; logo_url: string | null } | null })[] | null
    error: { message: string } | null
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const hits = (data || []).map(job => ({
    id: job.id,
    title: job.title,
    description: job.description,
    job_type: job.job_type,
    skills: job.skills,
    country: job.country,
    slug: job.slug,
    budget_amount: job.budget_amount,
    hourly_rate_min: job.hourly_rate_min,
    hourly_rate_max: job.hourly_rate_max,
    monthly_rate: job.monthly_rate,
    published_at: job.published_at,
    company_name: job.company_profiles?.company_name ?? '',
    company_logo_url: job.company_profiles?.logo_url ?? null,
  }))

  return NextResponse.json({
    hits,
    totalHits: hits.length,
    page,
    limit,
  })
}
