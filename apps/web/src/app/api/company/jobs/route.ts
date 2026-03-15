import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { syncJobToIndex } from '@/lib/meilisearch/sync'
import type { JobListing, ScreeningQuestion, JobStatus, JobType, ScreeningQuestionType } from '@freelancehub/database'

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
  const suffix = Math.random().toString(36).slice(2, 6)
  return `${base}-${suffix}`
}

interface ScreeningQuestionInput {
  question_text: string
  question_type: ScreeningQuestionType
  options?: string[] | null
}

interface CreateJobBody {
  title: string
  description: string
  job_type: JobType
  status?: JobStatus
  skills?: string[]
  country?: string
  screening_questions?: ScreeningQuestionInput[]
  // Fixed-price
  budget_amount?: number | null
  deadline?: string | null
  milestones?: { title: string; amount: number }[]
  // Hourly
  hourly_rate_min?: number | null
  hourly_rate_max?: number | null
  hours_per_week?: number | null
  estimated_duration?: string | null
  // Monthly salary
  monthly_rate?: number | null
  contract_duration?: string | null
  trial_period_days?: number | null
}

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify company role
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profileQuery = supabase.from('company_profiles') as any
  const { data: profile } = await profileQuery
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: { id: string } | null }

  if (!profile) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const url = new URL(request.url)
  const statusFilter = url.searchParams.get('status')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobsQuery = supabase.from('job_listings') as any
  let query = jobsQuery
    .select(`
      *,
      screening_questions(count)
    `)
    .eq('company_id', profile.id)
    .order('created_at', { ascending: false })

  if (statusFilter && statusFilter !== 'all') {
    // Frontend uses 'active' to mean 'published'
    const dbStatus = statusFilter === 'active' ? 'published' : statusFilter
    query = query.eq('status', dbStatus)
  }

  const { data, error } = await query as {
    data: (JobListing & { screening_questions: { count: number }[] })[] | null
    error: { message: string } | null
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Map status for frontend consumption
  const jobs = (data || []).map(job => ({
    ...job,
    screening_questions_count: job.screening_questions?.[0]?.count ?? 0,
    screening_questions: undefined,
  }))

  return NextResponse.json({ jobs })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify company role and get company_id
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profileQuery = supabase.from('company_profiles') as any
  const { data: profile } = await profileQuery
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: { id: string } | null }

  if (!profile) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const body = await request.json() as CreateJobBody
  const {
    title,
    description,
    job_type,
    status = 'draft',
    skills = [],
    country = 'Algeria',
    screening_questions = [],
    budget_amount,
    deadline,
    milestones,
    hourly_rate_min,
    hourly_rate_max,
    hours_per_week,
    estimated_duration,
    monthly_rate,
    contract_duration,
    trial_period_days,
  } = body

  // Validation
  if (!title || title.length < 3 || title.length > 100) {
    return NextResponse.json({ error: 'Title must be between 3 and 100 characters' }, { status: 400 })
  }
  if (!description) {
    return NextResponse.json({ error: 'Description is required' }, { status: 400 })
  }
  if (!job_type || !['fixed_price', 'hourly', 'monthly_salary'].includes(job_type)) {
    return NextResponse.json({ error: 'Invalid job_type' }, { status: 400 })
  }
  if (screening_questions.length > 5) {
    return NextResponse.json({ error: 'Maximum 5 screening questions allowed' }, { status: 400 })
  }

  const slug = generateSlug(title)
  const published_at = status === 'published' ? new Date().toISOString() : null

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobsInsert = supabase.from('job_listings') as any
  const { data: job, error: jobError } = await jobsInsert
    .insert({
      company_id: profile.id,
      title,
      description,
      job_type,
      status,
      slug,
      skills,
      country,
      published_at,
      budget_amount: budget_amount ?? null,
      deadline: deadline ?? null,
      milestones: milestones ?? [],
      hourly_rate_min: hourly_rate_min ?? null,
      hourly_rate_max: hourly_rate_max ?? null,
      hours_per_week: hours_per_week ?? null,
      estimated_duration: estimated_duration ?? null,
      monthly_rate: monthly_rate ?? null,
      contract_duration: contract_duration ?? null,
      trial_period_days: trial_period_days ?? null,
    })
    .select()
    .single() as { data: JobListing | null, error: { message: string } | null }

  if (jobError) return NextResponse.json({ error: jobError.message }, { status: 500 })
  if (!job) return NextResponse.json({ error: 'Failed to create job' }, { status: 500 })

  // Sync to Meilisearch if published
  if (job.status === 'published') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cpQuery = supabase.from('company_profiles') as any
    const { data: cp } = await cpQuery
      .select('company_name, logo_url')
      .eq('id', profile.id)
      .single() as { data: { company_name: string; logo_url: string | null } | null }
    await syncJobToIndex(job, cp?.company_name ?? '', cp?.logo_url)
  }

  // Insert screening questions
  if (screening_questions.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sqInsert = supabase.from('screening_questions') as any
    const { error: sqError } = await sqInsert.insert(
      screening_questions.map((sq, idx) => ({
        job_id: job.id,
        question_text: sq.question_text,
        question_type: sq.question_type,
        options: sq.options ?? null,
        sort_order: idx,
      }))
    )
    if (sqError) return NextResponse.json({ error: sqError.message }, { status: 500 })
  }

  return NextResponse.json({ job }, { status: 201 })
}
