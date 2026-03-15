import { NextResponse } from 'next/server'
import { syncJobToIndex, removeJobFromIndex } from '@/lib/meilisearch/sync'
import {
  db,
  getCompanyByUserId,
  getJobOwnedByCompany,
  updateJob,
  closeJob,
  deleteScreeningQuestions,
  insertScreeningQuestions,
} from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'
import type { JobStatus, JobType, ScreeningQuestionType } from '@freelancehub/database'

interface ScreeningQuestionInput {
  question_text: string
  question_type: ScreeningQuestionType
  options?: string[] | null
}

interface UpdateJobBody {
  title?: string
  description?: string
  job_type?: JobType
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getCompanyByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const job = await getJobOwnedByCompany(db, { jobId: id, companyId: profile.id })
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  return NextResponse.json({ job })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getCompanyByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const existingJob = await getJobOwnedByCompany(db, { jobId: id, companyId: profile.id })
  if (!existingJob) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  const body = await request.json() as UpdateJobBody

  // Validate title length if provided
  if (body.title && (body.title.length < 3 || body.title.length > 100)) {
    return NextResponse.json({ error: 'Title must be between 3 and 100 characters' }, { status: 400 })
  }
  if (body.screening_questions && body.screening_questions.length > 5) {
    return NextResponse.json({ error: 'Maximum 5 screening questions allowed' }, { status: 400 })
  }

  // Build updates object
  const updates: Parameters<typeof updateJob>[1]['updates'] = {
    updated_at: new Date(),
  }

  // Handle draft -> published transition
  if (body.status === 'published' && existingJob.status !== 'published') {
    updates.published_at = new Date()
  }

  if (body.title !== undefined) updates.title = body.title
  if (body.description !== undefined) updates.description = body.description
  if (body.job_type !== undefined) updates.job_type = body.job_type
  if (body.status !== undefined) updates.status = body.status
  if (body.skills !== undefined) updates.skills = body.skills
  if (body.country !== undefined) updates.country = body.country
  if (body.budget_amount !== undefined) updates.budget_amount = body.budget_amount
  if (body.deadline !== undefined) updates.deadline = body.deadline
  if (body.milestones !== undefined) updates.milestones = body.milestones
  if (body.hourly_rate_min !== undefined) updates.hourly_rate_min = body.hourly_rate_min
  if (body.hourly_rate_max !== undefined) updates.hourly_rate_max = body.hourly_rate_max
  if (body.hours_per_week !== undefined) updates.hours_per_week = body.hours_per_week
  if (body.estimated_duration !== undefined) updates.estimated_duration = body.estimated_duration
  if (body.monthly_rate !== undefined) updates.monthly_rate = body.monthly_rate
  if (body.contract_duration !== undefined) updates.contract_duration = body.contract_duration
  if (body.trial_period_days !== undefined) updates.trial_period_days = body.trial_period_days

  await updateJob(db, { jobId: id, updates })

  // Handle screening questions: delete existing and re-insert
  if (body.screening_questions !== undefined) {
    await deleteScreeningQuestions(db, { jobId: id })
    if (body.screening_questions.length > 0) {
      await insertScreeningQuestions(db, {
        jobId: id,
        questions: body.screening_questions,
      })
    }
  }

  // Fetch updated job with screening questions
  const updatedJob = await getJobOwnedByCompany(db, { jobId: id, companyId: profile.id })

  // Sync to Meilisearch
  if (updatedJob) {
    if (updatedJob.status === 'published') {
      await syncJobToIndex(updatedJob, profile.company_name, profile.logo_url ?? undefined)
    } else if (updatedJob.status === 'closed' || updatedJob.status === 'draft') {
      await removeJobFromIndex(id)
    }
  }

  return NextResponse.json({ job: updatedJob })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await getCompanyByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const existingJob = await getJobOwnedByCompany(db, { jobId: id, companyId: profile.id })
  if (!existingJob) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  // Soft delete: set status to 'closed'
  await closeJob(db, { jobId: id })

  // Remove from Meilisearch index
  await removeJobFromIndex(id)

  return NextResponse.json({ message: 'Job closed successfully' })
}
