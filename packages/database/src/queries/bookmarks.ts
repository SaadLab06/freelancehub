import { eq, and, desc, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { jobBookmarks, jobListings, companyProfiles, freelancerProfiles, screeningQuestions } from '../schema'
import type { JobType, JobStatus } from '../types'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface ToggleBookmarkInput {
  freelancerId: string
  jobSlug: string
}

export interface GetBookmarkedJobsInput {
  freelancerId: string
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface ToggleBookmarkResult {
  bookmarked: boolean
}

export interface BookmarkedJob {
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
  bookmark_created_at: Date
  screening_questions_count: number
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Toggle a bookmark for a freelancer on a job (identified by slug).
 * Looks up the freelancer profile by user_id and the job by slug.
 * Returns { bookmarked: true } if a bookmark was created, { bookmarked: false } if removed.
 * Returns null if the job is not found or not published, or if freelancer profile is not found.
 */
export async function toggleBookmark(
  db: Database,
  { freelancerId, jobSlug }: ToggleBookmarkInput
): Promise<ToggleBookmarkResult | null> {
  // Look up freelancer profile by user_id
  const profileRows = await db
    .select({ id: freelancerProfiles.id })
    .from(freelancerProfiles)
    .where(eq(freelancerProfiles.user_id, freelancerId))
    .limit(1)

  const profile = profileRows[0]
  if (!profile) return null

  // Look up the job by slug (must be published)
  const jobRows = await db
    .select({ id: jobListings.id })
    .from(jobListings)
    .where(and(eq(jobListings.slug, jobSlug), eq(jobListings.status, 'published')))
    .limit(1)

  const job = jobRows[0]
  if (!job) return null

  // Check if bookmark already exists
  const existingRows = await db
    .select({ id: jobBookmarks.id })
    .from(jobBookmarks)
    .where(and(eq(jobBookmarks.freelancer_id, profile.id), eq(jobBookmarks.job_id, job.id)))
    .limit(1)

  const existing = existingRows[0]

  if (existing) {
    // Remove bookmark
    await db.delete(jobBookmarks).where(eq(jobBookmarks.id, existing.id))
    return { bookmarked: false }
  } else {
    // Add bookmark
    await db.insert(jobBookmarks).values({
      freelancer_id: profile.id,
      job_id: job.id,
    })
    return { bookmarked: true }
  }
}

/**
 * Fetch all bookmarked jobs for a freelancer (by freelancer profile id).
 * Joins job_listings, company_profiles, and counts screening questions.
 * Ordered by bookmark created_at desc.
 */
export async function getBookmarkedJobs(
  db: Database,
  { freelancerId }: GetBookmarkedJobsInput
): Promise<BookmarkedJob[]> {
  // First, look up freelancer profile id from user_id
  const profileRows = await db
    .select({ id: freelancerProfiles.id })
    .from(freelancerProfiles)
    .where(eq(freelancerProfiles.user_id, freelancerId))
    .limit(1)

  const profile = profileRows[0]
  if (!profile) return []

  const rows = await db
    .select({
      bookmark_created_at: jobBookmarks.created_at,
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
    .from(jobBookmarks)
    .innerJoin(jobListings, eq(jobBookmarks.job_id, jobListings.id))
    .innerJoin(companyProfiles, eq(jobListings.company_id, companyProfiles.id))
    .where(eq(jobBookmarks.freelancer_id, profile.id))
    .orderBy(desc(jobBookmarks.created_at))

  if (rows.length === 0) return []

  // Fetch screening question counts for the returned jobs
  const jobIds = rows.map(r => r.id)
  let sqCounts: Record<string, number> = {}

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

  return rows.map(r => ({
    id: r.id,
    company_id: r.company_id,
    title: r.title,
    description: r.description,
    job_type: r.job_type,
    status: r.status,
    slug: r.slug,
    skills: r.skills,
    country: r.country,
    budget_amount: r.budget_amount,
    deadline: r.deadline,
    milestones: r.milestones,
    hourly_rate_min: r.hourly_rate_min,
    hourly_rate_max: r.hourly_rate_max,
    hours_per_week: r.hours_per_week,
    estimated_duration: r.estimated_duration,
    monthly_rate: r.monthly_rate,
    contract_duration: r.contract_duration,
    trial_period_days: r.trial_period_days,
    published_at: r.published_at,
    created_at: r.created_at,
    updated_at: r.updated_at,
    company_name: r.company_name,
    company_logo_url: r.company_logo_url,
    company_slug: r.company_slug,
    bookmark_created_at: r.bookmark_created_at,
    screening_questions_count: sqCounts[r.id] ?? 0,
  }))
}
