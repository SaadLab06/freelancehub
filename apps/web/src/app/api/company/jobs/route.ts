import { NextResponse } from 'next/server'
import { syncJobToIndex } from '@/lib/meilisearch/sync'
import { db, getCompanyByUserId, getCompanyJobs, createJob, insertScreeningQuestions } from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'
import type { JobStatus, JobType, ScreeningQuestionType } from '@freelancehub/database'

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
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getCompanyByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const url = new URL(request.url)
  const statusFilter = url.searchParams.get('status') ?? undefined

  const jobs = await getCompanyJobs(db, {
    companyId: profile.id,
    status: statusFilter,
  })

  return NextResponse.json({ jobs })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getCompanyByUserId(db, { userId: user.id })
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
  const publishedAt = status === 'published' ? new Date() : null

  const job = await createJob(db, {
    companyId: profile.id,
    title,
    description,
    jobType: job_type,
    status,
    skills,
    country,
    slug,
    publishedAt,
    budgetAmount: budget_amount ?? null,
    deadline: deadline ?? null,
    milestones: milestones ?? [],
    hourlyRateMin: hourly_rate_min ?? null,
    hourlyRateMax: hourly_rate_max ?? null,
    hoursPerWeek: hours_per_week ?? null,
    estimatedDuration: estimated_duration ?? null,
    monthlyRate: monthly_rate ?? null,
    contractDuration: contract_duration ?? null,
    trialPeriodDays: trial_period_days ?? null,
  })

  if (!job) return NextResponse.json({ error: 'Failed to create job' }, { status: 500 })

  // Sync to Meilisearch if published
  if (job.status === 'published') {
    await syncJobToIndex(job, profile.company_name, profile.logo_url ?? undefined)
  }

  // Insert screening questions
  if (screening_questions.length > 0) {
    await insertScreeningQuestions(db, {
      jobId: job.id,
      questions: screening_questions,
    })
  }

  return NextResponse.json({ job }, { status: 201 })
}
