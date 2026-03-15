import {
  eq,
  and,
  or,
  ilike,
  desc,
  sql,
  gte,
  lte,
} from 'drizzle-orm'
import type { Database } from '../db'
import { jobListings, screeningQuestions, companyProfiles } from '../schema'
import type { JobType, JobStatus, ScreeningQuestionType } from '../types'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetPublishedJobsInput {
  page?: number
  limit?: number
}

export interface GetJobBySlugInput {
  slug: string
}

export interface GetCompanyJobsInput {
  companyId: string
  status?: string
  page?: number
  limit?: number
}

export interface GetJobOwnedByCompanyInput {
  jobId: string
  companyId: string
}

export interface ScreeningQuestionInputItem {
  question_text: string
  question_type: ScreeningQuestionType
  options?: string[] | null
}

export interface CreateJobInput {
  companyId: string
  title: string
  description: string
  jobType: JobType
  status?: JobStatus
  skills?: string[]
  country?: string
  slug: string
  publishedAt?: Date | null
  budgetAmount?: number | null
  deadline?: string | null
  milestones?: { title: string; amount: number }[]
  hourlyRateMin?: number | null
  hourlyRateMax?: number | null
  hoursPerWeek?: number | null
  estimatedDuration?: string | null
  monthlyRate?: number | null
  contractDuration?: string | null
  trialPeriodDays?: number | null
}

export interface InsertScreeningQuestionsInput {
  jobId: string
  questions: ScreeningQuestionInputItem[]
}

export interface DeleteScreeningQuestionsInput {
  jobId: string
}

export interface UpdateJobInput {
  jobId: string
  updates: Partial<{
    title: string
    description: string
    job_type: JobType
    status: JobStatus
    skills: string[]
    country: string
    budget_amount: number | null
    deadline: string | null
    milestones: { title: string; amount: number }[]
    hourly_rate_min: number | null
    hourly_rate_max: number | null
    hours_per_week: number | null
    estimated_duration: string | null
    monthly_rate: number | null
    contract_duration: string | null
    trial_period_days: number | null
    published_at: Date | null
    updated_at: Date
  }>
}

export interface CloseJobInput {
  jobId: string
}

export interface SearchJobsFallbackInput {
  query?: string
  type?: string
  country?: string
  budgetMin?: number | null
  budgetMax?: number | null
  page?: number
  limit?: number
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface ScreeningQuestionResult {
  id: string
  job_id: string
  question_text: string
  question_type: ScreeningQuestionType
  options: unknown
  sort_order: number
  created_at: Date
}

export interface JobWithCompany {
  id: string
  company_id: string
  title: string
  description: string
  job_type: JobType
  status: JobStatus
  slug: string
  skills: string[] | null
  country: string | null
  budget_amount: string | null
  deadline: string | null
  milestones: unknown
  hourly_rate_min: string | null
  hourly_rate_max: string | null
  hours_per_week: number | null
  estimated_duration: string | null
  monthly_rate: string | null
  contract_duration: string | null
  trial_period_days: number | null
  published_at: Date | null
  created_at: Date
  updated_at: Date
  company_name: string
  company_logo_url: string | null
  company_slug: string
  screening_questions_count: number
}

export interface GetPublishedJobsResult {
  data: JobWithCompany[]
  total: number
  hasMore: boolean
}

export interface JobWithScreeningQuestions {
  id: string
  company_id: string
  title: string
  description: string
  job_type: JobType
  status: JobStatus
  slug: string
  skills: string[] | null
  country: string | null
  budget_amount: string | null
  deadline: string | null
  milestones: unknown
  hourly_rate_min: string | null
  hourly_rate_max: string | null
  hours_per_week: number | null
  estimated_duration: string | null
  monthly_rate: string | null
  contract_duration: string | null
  trial_period_days: number | null
  published_at: Date | null
  created_at: Date
  updated_at: Date
  screening_questions: ScreeningQuestionResult[]
}

export interface JobDetailWithCompany extends JobWithScreeningQuestions {
  company_name: string
  company_logo_url: string | null
  company_slug: string
}

export interface CompanyJobResult {
  id: string
  company_id: string
  title: string
  description: string
  job_type: JobType
  status: JobStatus
  slug: string
  skills: string[] | null
  country: string | null
  budget_amount: string | null
  deadline: string | null
  milestones: unknown
  hourly_rate_min: string | null
  hourly_rate_max: string | null
  hours_per_week: number | null
  estimated_duration: string | null
  monthly_rate: string | null
  contract_duration: string | null
  trial_period_days: number | null
  published_at: Date | null
  created_at: Date
  updated_at: Date
  screening_questions_count: number
}

export interface JobSearchHit {
  id: string
  title: string
  description: string
  job_type: JobType
  skills: string[] | null
  country: string | null
  slug: string
  budget_amount: string | null
  hourly_rate_min: string | null
  hourly_rate_max: string | null
  monthly_rate: string | null
  published_at: Date | null
  company_name: string
  company_logo_url: string | null
}

export interface SearchJobsFallbackResult {
  hits: JobSearchHit[]
  totalHits: number
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch published job listings with company profile join and screening question count.
 * Ordered by published_at desc, paginated.
 */
export async function getPublishedJobs(
  db: Database,
  { page = 1, limit = 20 }: GetPublishedJobsInput
): Promise<GetPublishedJobsResult> {
  const offset = (page - 1) * limit

  const rows = await db
    .select({
      id: jobListings.id,
      company_id: jobListings.company_id,
      title: jobListings.title,
      description: jobListings.description,
      job_type: jobListings.job_type,
      status: jobListings.status,
      slug: jobListings.slug,
      skills: jobListings.skills,
      country: jobListings.country,
      budget_amount: jobListings.budget_amount,
      deadline: jobListings.deadline,
      milestones: jobListings.milestones,
      hourly_rate_min: jobListings.hourly_rate_min,
      hourly_rate_max: jobListings.hourly_rate_max,
      hours_per_week: jobListings.hours_per_week,
      estimated_duration: jobListings.estimated_duration,
      monthly_rate: jobListings.monthly_rate,
      contract_duration: jobListings.contract_duration,
      trial_period_days: jobListings.trial_period_days,
      published_at: jobListings.published_at,
      created_at: jobListings.created_at,
      updated_at: jobListings.updated_at,
      company_name: companyProfiles.company_name,
      company_logo_url: companyProfiles.logo_url,
      company_slug: companyProfiles.slug,
    })
    .from(jobListings)
    .innerJoin(companyProfiles, eq(jobListings.company_id, companyProfiles.id))
    .where(eq(jobListings.status, 'published'))
    .orderBy(desc(jobListings.published_at))
    .limit(limit)
    .offset(offset)

  const countRows = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(jobListings)
    .where(eq(jobListings.status, 'published'))

  const total = countRows[0]?.total ?? 0

  // Fetch screening question counts for the returned jobs
  const jobIds = rows.map(r => r.id)
  let sqCounts: Record<string, number> = {}

  if (jobIds.length > 0) {
    const sqRows = await db
      .select({
        job_id: screeningQuestions.job_id,
        cnt: sql<number>`count(*)::int`,
      })
      .from(screeningQuestions)
      .where(
        sql`${screeningQuestions.job_id} = ANY(${sql.raw(`ARRAY[${jobIds.map(id => `'${id}'`).join(',')}]::uuid[]`)})`
      )
      .groupBy(screeningQuestions.job_id)

    sqCounts = sqRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.job_id] = row.cnt
      return acc
    }, {})
  }

  const data: JobWithCompany[] = rows.map(r => ({
    ...r,
    screening_questions_count: sqCounts[r.id] ?? 0,
  }))

  return {
    data,
    total,
    hasMore: offset + limit < total,
  }
}

/**
 * Fetch a single published job by slug, with company profile and screening questions.
 * Returns null if not found or not published.
 */
export async function getJobBySlug(
  db: Database,
  { slug }: GetJobBySlugInput
): Promise<JobDetailWithCompany | null> {
  const rows = await db
    .select({
      id: jobListings.id,
      company_id: jobListings.company_id,
      title: jobListings.title,
      description: jobListings.description,
      job_type: jobListings.job_type,
      status: jobListings.status,
      slug: jobListings.slug,
      skills: jobListings.skills,
      country: jobListings.country,
      budget_amount: jobListings.budget_amount,
      deadline: jobListings.deadline,
      milestones: jobListings.milestones,
      hourly_rate_min: jobListings.hourly_rate_min,
      hourly_rate_max: jobListings.hourly_rate_max,
      hours_per_week: jobListings.hours_per_week,
      estimated_duration: jobListings.estimated_duration,
      monthly_rate: jobListings.monthly_rate,
      contract_duration: jobListings.contract_duration,
      trial_period_days: jobListings.trial_period_days,
      published_at: jobListings.published_at,
      created_at: jobListings.created_at,
      updated_at: jobListings.updated_at,
      company_name: companyProfiles.company_name,
      company_logo_url: companyProfiles.logo_url,
      company_slug: companyProfiles.slug,
    })
    .from(jobListings)
    .innerJoin(companyProfiles, eq(jobListings.company_id, companyProfiles.id))
    .where(and(eq(jobListings.slug, slug), eq(jobListings.status, 'published')))
    .limit(1)

  const job = rows[0]
  if (!job) return null

  const sqRows = await db
    .select()
    .from(screeningQuestions)
    .where(eq(screeningQuestions.job_id, job.id))
    .orderBy(screeningQuestions.sort_order)

  return {
    ...job,
    screening_questions: sqRows as ScreeningQuestionResult[],
  }
}

/**
 * Fetch jobs owned by a company, with optional status filter.
 * Includes screening question count per job.
 * 'active' status is mapped to 'published' (frontend convention).
 */
export async function getCompanyJobs(
  db: Database,
  { companyId, status, page = 1, limit = 50 }: GetCompanyJobsInput
): Promise<CompanyJobResult[]> {
  const offset = (page - 1) * limit

  // Map frontend 'active' to db 'published'
  const dbStatus = status === 'active' ? 'published' : status

  const conditions = [eq(jobListings.company_id, companyId)]
  if (dbStatus && dbStatus !== 'all') {
    conditions.push(eq(jobListings.status, dbStatus as JobStatus))
  }

  const rows = await db
    .select({
      id: jobListings.id,
      company_id: jobListings.company_id,
      title: jobListings.title,
      description: jobListings.description,
      job_type: jobListings.job_type,
      status: jobListings.status,
      slug: jobListings.slug,
      skills: jobListings.skills,
      country: jobListings.country,
      budget_amount: jobListings.budget_amount,
      deadline: jobListings.deadline,
      milestones: jobListings.milestones,
      hourly_rate_min: jobListings.hourly_rate_min,
      hourly_rate_max: jobListings.hourly_rate_max,
      hours_per_week: jobListings.hours_per_week,
      estimated_duration: jobListings.estimated_duration,
      monthly_rate: jobListings.monthly_rate,
      contract_duration: jobListings.contract_duration,
      trial_period_days: jobListings.trial_period_days,
      published_at: jobListings.published_at,
      created_at: jobListings.created_at,
      updated_at: jobListings.updated_at,
    })
    .from(jobListings)
    .where(and(...conditions))
    .orderBy(desc(jobListings.created_at))
    .limit(limit)
    .offset(offset)

  const jobIds = rows.map(r => r.id)
  let sqCounts: Record<string, number> = {}

  if (jobIds.length > 0) {
    const sqRows = await db
      .select({
        job_id: screeningQuestions.job_id,
        cnt: sql<number>`count(*)::int`,
      })
      .from(screeningQuestions)
      .where(
        sql`${screeningQuestions.job_id} = ANY(${sql.raw(`ARRAY[${jobIds.map(id => `'${id}'`).join(',')}]::uuid[]`)})`
      )
      .groupBy(screeningQuestions.job_id)

    sqCounts = sqRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.job_id] = row.cnt
      return acc
    }, {})
  }

  return rows.map(r => ({
    ...r,
    screening_questions_count: sqCounts[r.id] ?? 0,
  }))
}

/**
 * Fetch a job owned by a specific company, with screening questions.
 * Returns null if job not found or not owned by the company.
 */
export async function getJobOwnedByCompany(
  db: Database,
  { jobId, companyId }: GetJobOwnedByCompanyInput
): Promise<JobWithScreeningQuestions | null> {
  const rows = await db
    .select()
    .from(jobListings)
    .where(and(eq(jobListings.id, jobId), eq(jobListings.company_id, companyId)))
    .limit(1)

  const job = rows[0]
  if (!job) return null

  const sqRows = await db
    .select()
    .from(screeningQuestions)
    .where(eq(screeningQuestions.job_id, jobId))
    .orderBy(screeningQuestions.sort_order)

  return {
    id: job.id,
    company_id: job.company_id,
    title: job.title,
    description: job.description,
    job_type: job.job_type,
    status: job.status,
    slug: job.slug,
    skills: job.skills,
    country: job.country,
    budget_amount: job.budget_amount,
    deadline: job.deadline,
    milestones: job.milestones,
    hourly_rate_min: job.hourly_rate_min,
    hourly_rate_max: job.hourly_rate_max,
    hours_per_week: job.hours_per_week,
    estimated_duration: job.estimated_duration,
    monthly_rate: job.monthly_rate,
    contract_duration: job.contract_duration,
    trial_period_days: job.trial_period_days,
    published_at: job.published_at,
    created_at: job.created_at,
    updated_at: job.updated_at,
    screening_questions: sqRows as ScreeningQuestionResult[],
  }
}

/**
 * Insert a new job listing. Returns the inserted row.
 * Screening questions are inserted separately via insertScreeningQuestions.
 */
export async function createJob(
  db: Database,
  {
    companyId,
    title,
    description,
    jobType,
    status = 'draft',
    skills = [],
    country = 'Algeria',
    slug,
    publishedAt,
    budgetAmount,
    deadline,
    milestones,
    hourlyRateMin,
    hourlyRateMax,
    hoursPerWeek,
    estimatedDuration,
    monthlyRate,
    contractDuration,
    trialPeriodDays,
  }: CreateJobInput
) {
  const rows = await db
    .insert(jobListings)
    .values({
      company_id: companyId,
      title,
      description,
      job_type: jobType,
      status,
      slug,
      skills,
      country,
      published_at: publishedAt ?? null,
      budget_amount: budgetAmount != null ? String(budgetAmount) : null,
      deadline: deadline ?? null,
      milestones: milestones ?? [],
      hourly_rate_min: hourlyRateMin != null ? String(hourlyRateMin) : null,
      hourly_rate_max: hourlyRateMax != null ? String(hourlyRateMax) : null,
      hours_per_week: hoursPerWeek ?? null,
      estimated_duration: estimatedDuration ?? null,
      monthly_rate: monthlyRate != null ? String(monthlyRate) : null,
      contract_duration: contractDuration ?? null,
      trial_period_days: trialPeriodDays ?? null,
    })
    .returning()

  return rows[0]
}

/**
 * Batch insert screening questions for a job.
 * sort_order is derived from array index.
 */
export async function insertScreeningQuestions(
  db: Database,
  { jobId, questions }: InsertScreeningQuestionsInput
): Promise<void> {
  if (questions.length === 0) return

  await db.insert(screeningQuestions).values(
    questions.map((sq, idx) => ({
      job_id: jobId,
      question_text: sq.question_text,
      question_type: sq.question_type,
      options: sq.options ?? null,
      sort_order: idx,
    }))
  )
}

/**
 * Delete all screening questions for a job (used in the update delete-and-reinsert pattern).
 */
export async function deleteScreeningQuestions(
  db: Database,
  { jobId }: DeleteScreeningQuestionsInput
): Promise<void> {
  await db.delete(screeningQuestions).where(eq(screeningQuestions.job_id, jobId))
}

/**
 * Update fields on a job listing. Only updates fields that are defined in `updates`.
 * Returns the updated row.
 */
export async function updateJob(
  db: Database,
  { jobId, updates }: UpdateJobInput
) {
  // Build the update set, skipping undefined values
  const set: Record<string, unknown> = {
    updated_at: updates.updated_at ?? new Date(),
  }

  if (updates.title !== undefined) set.title = updates.title
  if (updates.description !== undefined) set.description = updates.description
  if (updates.job_type !== undefined) set.job_type = updates.job_type
  if (updates.status !== undefined) set.status = updates.status
  if (updates.skills !== undefined) set.skills = updates.skills
  if (updates.country !== undefined) set.country = updates.country
  if (updates.budget_amount !== undefined) {
    set.budget_amount = updates.budget_amount != null ? String(updates.budget_amount) : null
  }
  if (updates.deadline !== undefined) set.deadline = updates.deadline
  if (updates.milestones !== undefined) set.milestones = updates.milestones
  if (updates.hourly_rate_min !== undefined) {
    set.hourly_rate_min = updates.hourly_rate_min != null ? String(updates.hourly_rate_min) : null
  }
  if (updates.hourly_rate_max !== undefined) {
    set.hourly_rate_max = updates.hourly_rate_max != null ? String(updates.hourly_rate_max) : null
  }
  if (updates.hours_per_week !== undefined) set.hours_per_week = updates.hours_per_week
  if (updates.estimated_duration !== undefined) set.estimated_duration = updates.estimated_duration
  if (updates.monthly_rate !== undefined) {
    set.monthly_rate = updates.monthly_rate != null ? String(updates.monthly_rate) : null
  }
  if (updates.contract_duration !== undefined) set.contract_duration = updates.contract_duration
  if (updates.trial_period_days !== undefined) set.trial_period_days = updates.trial_period_days
  if (updates.published_at !== undefined) set.published_at = updates.published_at

  const rows = await db
    .update(jobListings)
    .set(set)
    .where(eq(jobListings.id, jobId))
    .returning()

  return rows[0] ?? null
}

/**
 * Soft-close a job: set status = 'closed' and updated_at = now().
 */
export async function closeJob(
  db: Database,
  { jobId }: CloseJobInput
): Promise<void> {
  await db
    .update(jobListings)
    .set({ status: 'closed', updated_at: new Date() })
    .where(eq(jobListings.id, jobId))
}

/**
 * ILIKE fallback search used when Meilisearch is unavailable.
 * Filters: status = 'published', optional text match, type, country, budget range.
 * Returns { hits, totalHits } matching the Meilisearch response shape.
 */
export async function searchJobsFallback(
  db: Database,
  {
    query = '',
    type = '',
    country = '',
    budgetMin,
    budgetMax,
    page = 1,
    limit = 20,
  }: SearchJobsFallbackInput
): Promise<SearchJobsFallbackResult> {
  const offset = (page - 1) * limit

  const conditions = [eq(jobListings.status, 'published')]

  if (query) {
    conditions.push(
      or(
        ilike(jobListings.title, `%${query}%`),
        ilike(jobListings.description, `%${query}%`)
      )!
    )
  }
  if (type && type !== 'all') {
    conditions.push(eq(jobListings.job_type, type as JobType))
  }
  if (country) {
    conditions.push(eq(jobListings.country, country))
  }
  if (budgetMin != null) {
    conditions.push(gte(jobListings.budget_amount, String(budgetMin)))
  }
  if (budgetMax != null) {
    conditions.push(lte(jobListings.budget_amount, String(budgetMax)))
  }

  const whereClause = and(...conditions)

  const rows = await db
    .select({
      id: jobListings.id,
      title: jobListings.title,
      description: jobListings.description,
      job_type: jobListings.job_type,
      skills: jobListings.skills,
      country: jobListings.country,
      slug: jobListings.slug,
      budget_amount: jobListings.budget_amount,
      hourly_rate_min: jobListings.hourly_rate_min,
      hourly_rate_max: jobListings.hourly_rate_max,
      monthly_rate: jobListings.monthly_rate,
      published_at: jobListings.published_at,
      company_name: companyProfiles.company_name,
      company_logo_url: companyProfiles.logo_url,
    })
    .from(jobListings)
    .innerJoin(companyProfiles, eq(jobListings.company_id, companyProfiles.id))
    .where(whereClause)
    .orderBy(desc(jobListings.published_at))
    .limit(limit)
    .offset(offset)

  const hits: JobSearchHit[] = rows.map(r => ({
    id: r.id,
    title: r.title,
    description: r.description,
    job_type: r.job_type,
    skills: r.skills,
    country: r.country,
    slug: r.slug,
    budget_amount: r.budget_amount,
    hourly_rate_min: r.hourly_rate_min,
    hourly_rate_max: r.hourly_rate_max,
    monthly_rate: r.monthly_rate,
    published_at: r.published_at,
    company_name: r.company_name,
    company_logo_url: r.company_logo_url,
  }))

  return {
    hits,
    totalHits: hits.length,
  }
}
