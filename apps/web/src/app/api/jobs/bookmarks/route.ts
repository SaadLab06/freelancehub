import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, JobListing } from '@freelancehub/database'

interface BookmarkedJob extends JobListing {
  company_name: string
  company_logo_url: string | null
  company_slug: string
  bookmark_created_at: string
  screening_questions_count: number
}

export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profileQuery = supabase.from('freelancer_profiles') as any
  const { data: profile } = await profileQuery
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id'> | null }

  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 403 })

  // Fetch bookmarked jobs with job details, ordered by bookmark created_at DESC
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bookmarksQuery = supabase.from('job_bookmarks') as any
  const { data, error } = await bookmarksQuery
    .select(`
      created_at,
      job_listings!inner(
        *,
        company_profiles!inner(company_name, logo_url, slug),
        screening_questions(count)
      )
    `)
    .eq('freelancer_id', profile.id)
    .order('created_at', { ascending: false }) as {
      data: {
        created_at: string
        job_listings: JobListing & {
          company_profiles: { company_name: string; logo_url: string | null; slug: string }
          screening_questions: { count: number }[]
        }
      }[] | null
      error: { message: string } | null
    }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const jobs: BookmarkedJob[] = (data ?? []).map(row => ({
    ...row.job_listings,
    company_name: row.job_listings.company_profiles.company_name,
    company_logo_url: row.job_listings.company_profiles.logo_url,
    company_slug: row.job_listings.company_profiles.slug,
    bookmark_created_at: row.created_at,
    screening_questions_count: row.job_listings.screening_questions?.[0]?.count ?? 0,
    company_profiles: undefined as unknown as never,
    screening_questions: undefined as unknown as never,
  }))

  return NextResponse.json({ jobs })
}
