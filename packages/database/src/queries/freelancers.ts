import {
  eq,
  and,
  or,
  ilike,
  gte,
  lte,
  sql,
  desc,
  asc,
} from 'drizzle-orm'
import type { Database } from '../db'
import { freelancerProfiles, portfolioProjects } from '../schema'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetFreelancerByUserIdInput {
  userId: string
}

export interface UpsertFreelancerProfileInput {
  userId: string
  fullName: string
  skills: string[]
  hourlyRate?: number | null
  bio?: string | null
  avatarUrl?: string | null
  availability?: 'available' | 'not_available'
}

export interface SearchFreelancersInput {
  query?: string
  skills?: string[]
  availability?: 'available' | 'not_available' | 'all'
  rateMin?: number | null
  rateMax?: number | null
  sort?: 'rate_asc' | 'rate_desc' | 'newest'
  page?: number
  limit?: number
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface FreelancerProfileResult {
  id: string
  user_id: string
  full_name: string
  username: string
  country: string
  skills: string[] | null
  hourly_rate: string | null
  bio: string | null
  avatar_url: string | null
  availability: 'available' | 'not_available'
  is_kyc_verified: boolean | null
  is_profile_complete: boolean | null
  created_at: Date | null
  updated_at: Date | null
}

export interface FreelancerSearchResult {
  id: string
  user_id: string
  full_name: string
  username: string
  country: string
  skills: string[] | null
  hourly_rate: string | null
  bio: string | null
  avatar_url: string | null
  availability: 'available' | 'not_available'
  is_kyc_verified: boolean | null
  is_profile_complete: boolean | null
  created_at: Date | null
  portfolio_count: number
  rating: null
}

export interface SearchFreelancersResult {
  data: FreelancerSearchResult[]
  total: number
  hasMore: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildFreelancerUsername(fullName: string, userId: string): string {
  return (
    fullName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    userId.slice(0, 8)
  )
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch a freelancer profile by its owning user id.
 * Returns null if no profile exists yet.
 */
export async function getFreelancerByUserId(
  db: Database,
  { userId }: GetFreelancerByUserIdInput
): Promise<FreelancerProfileResult | null> {
  const rows = await db
    .select()
    .from(freelancerProfiles)
    .where(eq(freelancerProfiles.user_id, userId))
    .limit(1)
  return (rows[0] as FreelancerProfileResult) ?? null
}

/**
 * Create or update a freelancer profile for the given user.
 * Conflicts on user_id — updates all writable fields.
 * Country is hardcoded to 'Algeria' per Phase 1 decision.
 * Generates a username from full_name + userId prefix (stable across upserts).
 * Sets is_profile_complete when full_name and at least one skill are present.
 */
export async function upsertFreelancerProfile(
  db: Database,
  {
    userId,
    fullName,
    skills,
    hourlyRate,
    bio,
    avatarUrl,
    availability,
  }: UpsertFreelancerProfileInput
): Promise<FreelancerProfileResult> {
  const username = buildFreelancerUsername(fullName, userId)
  const trimmedName = fullName.trim()
  const skillsCapped = skills.slice(0, 20)
  const isProfileComplete = !!(trimmedName && skillsCapped.length > 0)

  const rows = await db
    .insert(freelancerProfiles)
    .values({
      user_id: userId,
      full_name: trimmedName,
      username,
      country: 'Algeria',
      skills: skillsCapped,
      hourly_rate: hourlyRate != null ? String(hourlyRate) : null,
      bio: bio?.trim() ?? null,
      avatar_url: avatarUrl ?? null,
      availability: availability ?? 'available',
      is_profile_complete: isProfileComplete,
    })
    .onConflictDoUpdate({
      target: freelancerProfiles.user_id,
      set: {
        full_name: trimmedName,
        username,
        skills: skillsCapped,
        hourly_rate: hourlyRate != null ? String(hourlyRate) : null,
        bio: bio?.trim() ?? null,
        avatar_url: avatarUrl ?? null,
        availability: availability ?? 'available',
        is_profile_complete: isProfileComplete,
        updated_at: new Date(),
      },
    })
    .returning()

  return rows[0] as FreelancerProfileResult
}

/**
 * Search freelancers with filters, sorting, and pagination.
 *
 * Always filters to is_kyc_verified = true AND is_profile_complete = true
 * per SRCH-03 — unverified/incomplete profiles are invisible.
 *
 * Text search: ILIKE on full_name and bio.
 * Skills: AND match (freelancer must have ALL listed skills via array containment).
 * Sort: rate_asc | rate_desc | newest (default).
 *
 * Also fetches portfolio_count per freelancer.
 * Rating is null placeholder until Phase 6 (reviews system).
 */
export async function searchFreelancers(
  db: Database,
  {
    query = '',
    skills = [],
    availability = 'all',
    rateMin,
    rateMax,
    sort = 'newest',
    page = 1,
    limit = 20,
  }: SearchFreelancersInput
): Promise<SearchFreelancersResult> {
  // ── Build where conditions ────────────────────────────────────────────────
  const conditions = [
    eq(freelancerProfiles.is_kyc_verified, true),
    eq(freelancerProfiles.is_profile_complete, true),
  ]

  if (query) {
    conditions.push(
      or(
        ilike(freelancerProfiles.full_name, `%${query}%`),
        ilike(freelancerProfiles.bio, `%${query}%`)
      )!
    )
  }

  if (skills.length > 0) {
    // @> array containment: freelancer must have ALL listed skills
    conditions.push(
      sql`${freelancerProfiles.skills} @> ${sql.raw(`ARRAY[${skills.map(s => `'${s.replace(/'/g, "''")}'`).join(',')}]::text[]`)}`
    )
  }

  if (availability === 'available') {
    conditions.push(eq(freelancerProfiles.availability, 'available'))
  } else if (availability === 'not_available') {
    conditions.push(eq(freelancerProfiles.availability, 'not_available'))
  }

  if (rateMin != null) {
    conditions.push(gte(freelancerProfiles.hourly_rate, String(rateMin)))
  }
  if (rateMax != null) {
    conditions.push(lte(freelancerProfiles.hourly_rate, String(rateMax)))
  }

  const whereClause = and(...conditions)

  // ── Ordering ──────────────────────────────────────────────────────────────
  const orderClause =
    sort === 'rate_asc'
      ? asc(freelancerProfiles.hourly_rate)
      : sort === 'rate_desc'
        ? desc(freelancerProfiles.hourly_rate)
        : desc(freelancerProfiles.created_at)

  // ── Fetch paginated rows ──────────────────────────────────────────────────
  const offset = (page - 1) * limit

  const rows = await db
    .select({
      id: freelancerProfiles.id,
      user_id: freelancerProfiles.user_id,
      full_name: freelancerProfiles.full_name,
      username: freelancerProfiles.username,
      country: freelancerProfiles.country,
      skills: freelancerProfiles.skills,
      hourly_rate: freelancerProfiles.hourly_rate,
      bio: freelancerProfiles.bio,
      avatar_url: freelancerProfiles.avatar_url,
      availability: freelancerProfiles.availability,
      is_kyc_verified: freelancerProfiles.is_kyc_verified,
      is_profile_complete: freelancerProfiles.is_profile_complete,
      created_at: freelancerProfiles.created_at,
    })
    .from(freelancerProfiles)
    .where(whereClause)
    .orderBy(orderClause)
    .limit(limit)
    .offset(offset)

  // ── Fetch total count ─────────────────────────────────────────────────────
  const countRows = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(freelancerProfiles)
    .where(whereClause)

  const total = countRows[0]?.total ?? 0

  // ── Fetch portfolio counts ────────────────────────────────────────────────
  const freelancerIds = rows.map(r => r.id)
  let portfolioCounts: Record<string, number> = {}

  if (freelancerIds.length > 0) {
    const portfolioRows = await db
      .select({
        freelancer_id: portfolioProjects.freelancer_id,
        cnt: sql<number>`count(*)::int`,
      })
      .from(portfolioProjects)
      .where(
        sql`${portfolioProjects.freelancer_id} = ANY(${sql.raw(`ARRAY[${freelancerIds.map(id => `'${id}'`).join(',')}]::uuid[]`)})`
      )
      .groupBy(portfolioProjects.freelancer_id)

    portfolioCounts = portfolioRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.freelancer_id] = row.cnt
      return acc
    }, {})
  }

  // ── Assemble results ──────────────────────────────────────────────────────
  const data: FreelancerSearchResult[] = rows.map(r => ({
    id: r.id,
    user_id: r.user_id,
    full_name: r.full_name,
    username: r.username,
    country: r.country,
    skills: r.skills,
    hourly_rate: r.hourly_rate,
    bio: r.bio,
    avatar_url: r.avatar_url,
    availability: r.availability,
    is_kyc_verified: r.is_kyc_verified,
    is_profile_complete: r.is_profile_complete,
    created_at: r.created_at,
    portfolio_count: portfolioCounts[r.id] ?? 0,
    rating: null,
  }))

  return {
    data,
    total,
    hasMore: data.length === limit,
  }
}
