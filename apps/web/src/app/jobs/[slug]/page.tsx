import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import type { JobListing, ScreeningQuestion, FreelancerProfile } from '@freelancehub/database'
import JobDetail from '@/components/jobs/JobDetail'
import KycGateBanner from '@/components/jobs/KycGateBanner'
import Link from 'next/link'

interface JobDetailPageProps {
  params: Promise<{ slug: string }>
}

interface JobWithCompany extends JobListing {
  company_name: string
  company_logo_url: string | null
  company_slug: string
  screening_questions: ScreeningQuestion[]
}

async function getJob(slug: string): Promise<JobWithCompany | null> {
  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobsQuery = supabase.from('job_listings') as any
  const { data } = await jobsQuery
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
    }

  if (!data) return null

  const { company_profiles, ...rest } = data
  return {
    ...rest,
    company_name: company_profiles.company_name,
    company_logo_url: company_profiles.logo_url,
    company_slug: company_profiles.slug,
    screening_questions: data.screening_questions ?? [],
  }
}

export async function generateMetadata({ params }: JobDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const job = await getJob(slug)

  if (!job) {
    return { title: 'Job Not Found — FreelanceHub' }
  }

  return {
    title: `${job.title} at ${job.company_name} — FreelanceHub`,
    description: job.description.slice(0, 160),
  }
}

function mapEmploymentType(jobType: string): string {
  switch (jobType) {
    case 'fixed_price': return 'CONTRACTOR'
    case 'hourly': return 'PART_TIME'
    case 'monthly_salary': return 'FULL_TIME'
    default: return 'CONTRACTOR'
  }
}

function buildJobPostingSchema(job: JobWithCompany): string {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    'title': job.title,
    'description': job.description,
    'datePosted': job.published_at,
    'employmentType': mapEmploymentType(job.job_type),
    'hiringOrganization': {
      '@type': 'Organization',
      'name': job.company_name,
    },
    'jobLocation': {
      '@type': 'Place',
      'address': {
        '@type': 'PostalAddress',
        'addressCountry': 'DZ',
      },
    },
  }

  if (job.deadline) {
    schema['validThrough'] = job.deadline
  }

  if (job.job_type === 'fixed_price' && job.budget_amount) {
    schema['baseSalary'] = {
      '@type': 'MonetaryAmount',
      'currency': 'USD',
      'value': { '@type': 'QuantitativeValue', 'value': job.budget_amount, 'unitText': 'FIXED' },
    }
  } else if (job.job_type === 'hourly' && (job.hourly_rate_min || job.hourly_rate_max)) {
    schema['baseSalary'] = {
      '@type': 'MonetaryAmount',
      'currency': 'USD',
      'value': {
        '@type': 'QuantitativeValue',
        'minValue': job.hourly_rate_min,
        'maxValue': job.hourly_rate_max,
        'unitText': 'HOUR',
      },
    }
  } else if (job.job_type === 'monthly_salary' && job.monthly_rate) {
    schema['baseSalary'] = {
      '@type': 'MonetaryAmount',
      'currency': 'USD',
      'value': { '@type': 'QuantitativeValue', 'value': job.monthly_rate, 'unitText': 'MONTH' },
    }
  }

  if (job.skills && job.skills.length > 0) {
    schema['skills'] = job.skills.join(', ')
  }

  // Serialize to JSON — all values come from our own DB, not user-controlled HTML
  return JSON.stringify(schema)
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { slug } = await params
  const job = await getJob(slug)

  if (!job) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let isFreelancer = false
  let isKycVerified = false

  if (user) {
    const { data: profile } = await supabase
      .from('freelancer_profiles')
      .select('is_kyc_verified')
      .eq('user_id', user.id)
      .single() as { data: Pick<FreelancerProfile, 'is_kyc_verified'> | null, error: unknown }

    if (profile !== null) {
      isFreelancer = true
      isKycVerified = profile.is_kyc_verified ?? false
    }
  }

  const showKycGate = isFreelancer && !isKycVerified
  // JSON-LD is built from server-controlled data only — no user HTML input
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jsonLdScript = buildJobPostingSchema(job)

  return (
    <>
      {/* JobPosting JSON-LD for Google for Jobs indexing */}
      {/* Content is server-generated from DB fields — not user-provided HTML */}
      {/* eslint-disable-next-line @next/next/no-script-tags-in-head */}
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript }}
      />

      <div className="min-h-screen bg-neutral-50">
        <nav className="bg-white border-b border-neutral-200 px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <Link href="/jobs" className="text-xl font-bold text-secondary">FreelanceHub</Link>
            <div className="flex items-center gap-4">
              <Link href="/jobs" className="text-sm text-neutral-600 hover:text-secondary">
                Back to Job Board
              </Link>
              {user ? (
                <form action="/logout" method="POST">
                  <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
                </form>
              ) : (
                <Link href="/login" className="text-sm text-neutral-600 hover:text-secondary">Login</Link>
              )}
            </div>
          </div>
        </nav>

        <main className="max-w-3xl mx-auto px-6 py-10">
          {showKycGate && (
            <div className="mb-6">
              <KycGateBanner />
            </div>
          )}

          <div className="bg-white rounded-xl shadow-card p-8">
            <JobDetail job={job} />

            {/* Apply section */}
            <div className="mt-8 pt-6 border-t border-neutral-100 flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm text-neutral-500">
                Apply for <strong>{job.title}</strong> at <strong>{job.company_name}</strong>
              </p>
              {isFreelancer ? (
                isKycVerified ? (
                  <button className="px-6 py-2.5 bg-green-500 text-white rounded-lg font-semibold text-sm hover:bg-green-600 transition-colors">
                    Apply Now
                  </button>
                ) : (
                  <button
                    disabled
                    title="Complete KYC to apply"
                    className="px-6 py-2.5 bg-neutral-200 text-neutral-400 rounded-lg font-semibold text-sm cursor-not-allowed"
                  >
                    Apply (KYC required)
                  </button>
                )
              ) : !user ? (
                <Link
                  href="/login"
                  className="px-6 py-2.5 bg-secondary text-white rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity"
                >
                  Login to Apply
                </Link>
              ) : null}
            </div>
          </div>
        </main>
      </div>
    </>
  )
}
