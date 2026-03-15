import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { JobListing, ScreeningQuestion } from '@freelancehub/database'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobsQuery = supabase.from('job_listings') as any
  const { data, error } = await jobsQuery
    .select(`
      *,
      company_profiles!inner(company_name, logo_url, slug),
      screening_questions(*)
    `)
    .eq('slug', slug)
    .eq('status', 'published')
    .single() as {
      data: (JobListing & {
        company_profiles: { company_name: string; logo_url: string | null; slug: string }
        screening_questions: ScreeningQuestion[]
      }) | null
      error: { message: string } | null
    }

  if (error || !data) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  const job = {
    ...data,
    company_name: data.company_profiles.company_name,
    company_logo_url: data.company_profiles.logo_url,
    company_slug: data.company_profiles.slug,
    screening_questions: data.screening_questions ?? [],
    company_profiles: undefined as unknown as never,
  }

  return NextResponse.json({ job })
}
