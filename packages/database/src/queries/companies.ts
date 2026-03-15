import { eq } from 'drizzle-orm'
import type { Database } from '../db'
import { companyProfiles } from '../schema'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetCompanyByUserIdInput {
  userId: string
}

export interface UpsertCompanyProfileInput {
  userId: string
  companyName: string
  siret: string
  industry?: string | null
  description?: string | null
  logoUrl?: string | null
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface CompanyProfileResult {
  id: string
  user_id: string
  company_name: string
  siret: string
  industry: string | null
  description: string | null
  logo_url: string | null
  slug: string
  is_profile_complete: boolean | null
  job_postings_count: number | null
  hires_count: number | null
  created_at: Date | null
  updated_at: Date | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildCompanySlug(companyName: string, userId: string): string {
  return (
    companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    userId.slice(0, 8)
  )
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch a company profile by its owning user id.
 * Returns null if no profile exists yet.
 */
export async function getCompanyByUserId(
  db: Database,
  { userId }: GetCompanyByUserIdInput
): Promise<CompanyProfileResult | null> {
  const rows = await db
    .select()
    .from(companyProfiles)
    .where(eq(companyProfiles.user_id, userId))
    .limit(1)
  return (rows[0] as CompanyProfileResult) ?? null
}

/**
 * Create or update a company profile for the given user.
 * Conflicts on user_id — updates all writable fields.
 * Generates a slug from company_name + userId prefix (stable across upserts).
 * Sets is_profile_complete when company_name and siret are both present.
 */
export async function upsertCompanyProfile(
  db: Database,
  {
    userId,
    companyName,
    siret,
    industry,
    description,
    logoUrl,
  }: UpsertCompanyProfileInput
): Promise<CompanyProfileResult> {
  const slug = buildCompanySlug(companyName, userId)
  const isProfileComplete = !!(companyName && siret)

  const rows = await db
    .insert(companyProfiles)
    .values({
      user_id: userId,
      company_name: companyName,
      siret,
      industry: industry ?? null,
      description: description ?? null,
      logo_url: logoUrl ?? null,
      slug,
      is_profile_complete: isProfileComplete,
    })
    .onConflictDoUpdate({
      target: companyProfiles.user_id,
      set: {
        company_name: companyName,
        siret,
        industry: industry ?? null,
        description: description ?? null,
        logo_url: logoUrl ?? null,
        slug,
        is_profile_complete: isProfileComplete,
        updated_at: new Date(),
      },
    })
    .returning()

  return rows[0] as CompanyProfileResult
}
