import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import client from './client'
import type { JobListing } from '@freelancehub/database'

const INDEX_NAME = 'jobs'

export interface JobDocument {
  id: string
  title: string
  description: string
  job_type: string
  skills: string[]
  country: string
  company_name: string
  company_logo_url: string | null
  slug: string
  budget_amount: number | null
  hourly_rate_min: number | null
  hourly_rate_max: number | null
  monthly_rate: number | null
  published_at: string | null
}

async function configureIndex() {
  if (!client) return
  const index = client.index(INDEX_NAME)

  await index.updateSettings({
    searchableAttributes: ['title', 'description', 'skills', 'company_name'],
    filterableAttributes: ['job_type', 'skills', 'country', 'status'],
    sortableAttributes: ['published_at', 'budget_amount', 'hourly_rate_min', 'monthly_rate'],
  })
}

export async function syncJobToIndex(
  job: JobListing,
  companyName: string,
  companyLogoUrl?: string | null
): Promise<void> {
  if (!client) return

  try {
    const index = client.index(INDEX_NAME)
    const document: JobDocument = {
      id: job.id,
      title: job.title,
      description: job.description,
      job_type: job.job_type,
      skills: job.skills ?? [],
      country: job.country ?? '',
      company_name: companyName,
      company_logo_url: companyLogoUrl ?? null,
      slug: job.slug,
      budget_amount: job.budget_amount != null ? parseFloat(job.budget_amount) : null,
      hourly_rate_min: job.hourly_rate_min != null ? parseFloat(job.hourly_rate_min) : null,
      hourly_rate_max: job.hourly_rate_max != null ? parseFloat(job.hourly_rate_max) : null,
      monthly_rate: job.monthly_rate != null ? parseFloat(job.monthly_rate) : null,
      published_at: job.published_at != null ? job.published_at.toISOString() : null,
    }
    await index.addDocuments([document])
  } catch (err) {
    console.error('[Meilisearch] syncJobToIndex failed:', err)
  }
}

export async function removeJobFromIndex(jobId: string): Promise<void> {
  if (!client) return

  try {
    const index = client.index(INDEX_NAME)
    await index.deleteDocument(jobId)
  } catch (err) {
    console.error('[Meilisearch] removeJobFromIndex failed:', err)
  }
}

export async function fullReindex(): Promise<number> {
  if (!client) {
    console.warn('[Meilisearch] fullReindex skipped — client not configured')
    return 0
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  // fullReindex uses Supabase JS client for bulk fetch with nested join.
  // This is intentional — Supabase's nested select syntax is more ergonomic
  // for this one-off admin operation than a manual Drizzle join.
  const adminClient = createSupabaseClient(supabaseUrl, serviceRoleKey)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query = adminClient.from('job_listings') as any
  const { data: jobs, error } = await query
    .select(`
      *,
      company_profiles(company_name, logo_url)
    `)
    .eq('status', 'published') as {
      data: (JobListing & { company_profiles: { company_name: string; logo_url: string | null } | null })[] | null
      error: { message: string } | null
    }

  if (error) {
    console.error('[Meilisearch] fullReindex fetch error:', error.message)
    return 0
  }

  const documents: JobDocument[] = (jobs || []).map(job => ({
    id: job.id,
    title: job.title,
    description: job.description,
    job_type: job.job_type,
    skills: job.skills ?? [],
    country: job.country ?? '',
    company_name: job.company_profiles?.company_name ?? '',
    company_logo_url: job.company_profiles?.logo_url ?? null,
    slug: job.slug,
    budget_amount: job.budget_amount != null ? parseFloat(job.budget_amount) : null,
    hourly_rate_min: job.hourly_rate_min != null ? parseFloat(job.hourly_rate_min) : null,
    hourly_rate_max: job.hourly_rate_max != null ? parseFloat(job.hourly_rate_max) : null,
    monthly_rate: job.monthly_rate != null ? parseFloat(job.monthly_rate) : null,
    published_at: job.published_at != null ? job.published_at.toISOString() : null,
  }))

  if (documents.length > 0) {
    await configureIndex()
    const index = client.index(INDEX_NAME)
    await index.addDocuments(documents)
  }

  return documents.length
}
