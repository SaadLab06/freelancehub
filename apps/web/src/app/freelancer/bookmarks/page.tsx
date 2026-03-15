import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, JobListing } from '@freelancehub/database'
import Link from 'next/link'

interface BookmarkedJob extends JobListing {
  company_name: string
  company_logo_url: string | null
  company_slug: string
  bookmark_created_at: string
  screening_questions_count: number
}

function getBudgetSummary(job: JobListing): string {
  if (job.job_type === 'fixed_price' && job.budget_amount) {
    return `$${job.budget_amount.toLocaleString()} fixed`
  }
  if (job.job_type === 'hourly') {
    if (job.hourly_rate_min && job.hourly_rate_max) return `$${job.hourly_rate_min}–$${job.hourly_rate_max}/hr`
    if (job.hourly_rate_min) return `From $${job.hourly_rate_min}/hr`
    if (job.hourly_rate_max) return `Up to $${job.hourly_rate_max}/hr`
  }
  if (job.job_type === 'monthly_salary' && job.monthly_rate) {
    return `$${job.monthly_rate.toLocaleString()}/mo`
  }
  return ''
}

function getJobTypeBadge(jobType: string): { label: string; className: string } {
  switch (jobType) {
    case 'fixed_price': return { label: 'Fixed Price', className: 'bg-blue-100 text-blue-700' }
    case 'hourly': return { label: 'Hourly', className: 'bg-purple-100 text-purple-700' }
    case 'monthly_salary': return { label: 'Monthly', className: 'bg-green-100 text-green-700' }
    default: return { label: jobType, className: 'bg-neutral-100 text-neutral-600' }
  }
}

export default async function BookmarksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Verify freelancer role
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('id, is_kyc_verified')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id' | 'is_kyc_verified'> | null, error: unknown }

  if (!profile) redirect('/freelancer/dashboard')

  // Fetch bookmarked jobs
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

  if (error) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <p className="text-neutral-600">Failed to load saved jobs. Please try again.</p>
      </div>
    )
  }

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

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/jobs" className="text-xl font-bold text-secondary">FreelanceHub</Link>
          <div className="flex items-center gap-4">
            <Link href="/jobs" className="text-sm text-neutral-600 hover:text-secondary">Job Board</Link>
            <Link href="/freelancer/dashboard" className="text-sm text-neutral-600 hover:text-secondary">Dashboard</Link>
            <form action="/logout" method="POST">
              <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
            </form>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-heading">Saved Jobs</h1>
          <p className="text-neutral-600 mt-1">
            {jobs.length > 0
              ? `${jobs.length} saved job${jobs.length !== 1 ? 's' : ''}`
              : 'Your bookmarked jobs appear here'}
          </p>
        </div>

        {jobs.length === 0 ? (
          <div className="bg-white rounded-xl shadow-card px-6 py-16 text-center">
            <p className="text-neutral-500 text-lg font-medium">No saved jobs yet</p>
            <p className="text-neutral-400 text-sm mt-1 mb-6">
              Browse the job board and bookmark jobs you are interested in.
            </p>
            <Link
              href="/jobs"
              className="px-5 py-2.5 bg-secondary text-white rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Browse Job Board
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map(job => {
              const badge = getJobTypeBadge(job.job_type)
              const budgetSummary = getBudgetSummary(job)
              return (
                <div key={job.id} className="bg-white rounded-xl shadow-card px-6 py-4">
                  <div className="flex items-center gap-4">
                    {/* Company logo */}
                    {job.company_logo_url ? (
                      <img
                        src={job.company_logo_url}
                        alt={`${job.company_name} logo`}
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-neutral-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0 border border-neutral-200">
                        <span className="text-sm font-bold text-neutral-400">
                          {job.company_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/jobs/${job.slug}`}
                          className="font-semibold text-heading leading-tight hover:text-secondary transition-colors truncate"
                        >
                          {job.title}
                        </Link>
                        <span className={`flex-shrink-0 text-xs font-medium px-2.5 py-0.5 rounded-full ${badge.className}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <p className="text-sm text-neutral-500">{job.company_name}</p>
                        {budgetSummary && (
                          <span className="text-sm font-semibold text-heading">{budgetSummary}</span>
                        )}
                        {(job.skills ?? []).slice(0, 3).map(skill => (
                          <span key={skill} className="text-xs bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-full">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action */}
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="flex-shrink-0 px-4 py-2 bg-secondary text-white rounded-lg font-medium text-sm hover:opacity-90 transition-opacity"
                    >
                      View Job
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
