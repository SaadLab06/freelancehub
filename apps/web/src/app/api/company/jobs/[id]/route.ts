import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { syncJobToIndex, removeJobFromIndex } from '@/lib/meilisearch/sync'
import type { JobListing, ScreeningQuestion, JobStatus, JobType, ScreeningQuestionType } from '@freelancehub/database'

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

async function getCompanyId(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<string | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query = supabase.from('company_profiles') as any
  const { data } = await query
    .select('id')
    .eq('user_id', userId)
    .single() as { data: { id: string } | null }
  return data?.id ?? null
}

async function getJobOwnedBy(
  supabase: Awaited<ReturnType<typeof createClient>>,
  jobId: string,
  companyId: string
): Promise<(JobListing & { screening_questions: ScreeningQuestion[] }) | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query = supabase.from('job_listings') as any
  const { data } = await query
    .select(`*, screening_questions(*)`)
    .eq('id', jobId)
    .eq('company_id', companyId)
    .single() as { data: (JobListing & { screening_questions: ScreeningQuestion[] }) | null }
  return data
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const companyId = await getCompanyId(supabase, user.id)
  if (!companyId) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const job = await getJobOwnedBy(supabase, id, companyId)
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  return NextResponse.json({ job })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const companyId = await getCompanyId(supabase, user.id)
  if (!companyId) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const existingJob = await getJobOwnedBy(supabase, id, companyId)
  if (!existingJob) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  const body = await request.json() as UpdateJobBody

  // Validate title length if provided
  if (body.title && (body.title.length < 3 || body.title.length > 100)) {
    return NextResponse.json({ error: 'Title must be between 3 and 100 characters' }, { status: 400 })
  }
  if (body.screening_questions && body.screening_questions.length > 5) {
    return NextResponse.json({ error: 'Maximum 5 screening questions allowed' }, { status: 400 })
  }

  // Handle draft -> published transition
  // Use Record<string, unknown> for the update payload sent to Supabase
  // (Drizzle inferred types differ from Supabase insert types for timestamps/numerics)
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  }
  if (body.status === 'published' && existingJob.status !== 'published') {
    updatePayload.published_at = new Date().toISOString()
  }
  if (body.title !== undefined) updatePayload.title = body.title
  if (body.description !== undefined) updatePayload.description = body.description
  if (body.job_type !== undefined) updatePayload.job_type = body.job_type
  if (body.status !== undefined) updatePayload.status = body.status
  if (body.skills !== undefined) updatePayload.skills = body.skills
  if (body.country !== undefined) updatePayload.country = body.country
  if (body.budget_amount !== undefined) updatePayload.budget_amount = body.budget_amount
  if (body.deadline !== undefined) updatePayload.deadline = body.deadline
  if (body.milestones !== undefined) updatePayload.milestones = body.milestones
  if (body.hourly_rate_min !== undefined) updatePayload.hourly_rate_min = body.hourly_rate_min
  if (body.hourly_rate_max !== undefined) updatePayload.hourly_rate_max = body.hourly_rate_max
  if (body.hours_per_week !== undefined) updatePayload.hours_per_week = body.hours_per_week
  if (body.estimated_duration !== undefined) updatePayload.estimated_duration = body.estimated_duration
  if (body.monthly_rate !== undefined) updatePayload.monthly_rate = body.monthly_rate
  if (body.contract_duration !== undefined) updatePayload.contract_duration = body.contract_duration
  if (body.trial_period_days !== undefined) updatePayload.trial_period_days = body.trial_period_days

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobUpdate = supabase.from('job_listings') as any
  const { data: job, error: updateError } = await jobUpdate
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single() as { data: JobListing | null, error: { message: string } | null }

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })
  if (!job) return NextResponse.json({ error: 'Update failed' }, { status: 500 })

  // Handle screening questions: delete existing and re-insert
  if (body.screening_questions !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sqDelete = supabase.from('screening_questions') as any
    await sqDelete.delete().eq('job_id', id)

    if (body.screening_questions.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sqInsert = supabase.from('screening_questions') as any
      const { error: sqError } = await sqInsert.insert(
        body.screening_questions.map((sq, idx) => ({
          job_id: id,
          question_text: sq.question_text,
          question_type: sq.question_type,
          options: sq.options ?? null,
          sort_order: idx,
        }))
      )
      if (sqError) return NextResponse.json({ error: sqError.message }, { status: 500 })
    }
  }

  // Fetch updated job with screening questions
  const updatedJob = await getJobOwnedBy(supabase, id, companyId)

  // Sync to Meilisearch
  if (updatedJob) {
    if (updatedJob.status === 'published') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cpQuery = supabase.from('company_profiles') as any
      const { data: cp } = await cpQuery
        .select('company_name, logo_url')
        .eq('id', companyId)
        .single() as { data: { company_name: string; logo_url: string | null } | null }
      await syncJobToIndex(updatedJob, cp?.company_name ?? '', cp?.logo_url)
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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const companyId = await getCompanyId(supabase, user.id)
  if (!companyId) return NextResponse.json({ error: 'Company profile not found' }, { status: 403 })

  const existingJob = await getJobOwnedBy(supabase, id, companyId)
  if (!existingJob) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  // Soft delete: set status to 'closed'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobUpdate = supabase.from('job_listings') as any
  const { error } = await jobUpdate
    .update({ status: 'closed', updated_at: new Date().toISOString() })
    .eq('id', id) as { error: { message: string } | null }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Remove from Meilisearch index
  await removeJobFromIndex(id)

  return NextResponse.json({ message: 'Job closed successfully' })
}
