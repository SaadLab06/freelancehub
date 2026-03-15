import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { CompanyProfile } from '@freelancehub/database'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return {
    title: `Company Profile | FreelanceHub`,
    description: `View this verified company's profile and job postings on FreelanceHub.`,
  }
}

export default async function CompanyPublicProfilePage({ params }: Props) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: profile, error } = await supabase
    .from('company_profiles')
    .select('id, industry, description, logo_url, slug, is_profile_complete, job_postings_count, hires_count, created_at')
    .eq('slug', slug)
    .eq('is_profile_complete', true)
    .single() as {
      data: Pick<CompanyProfile, 'id' | 'industry' | 'description' | 'logo_url' | 'slug' | 'is_profile_complete' | 'job_postings_count' | 'hires_count' | 'created_at'> | null
      error: unknown
    }

  if (error || !profile) notFound()

  const joinedYear = profile.created_at instanceof Date
    ? profile.created_at.getFullYear()
    : new Date(profile.created_at ?? Date.now()).getFullYear()

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Header card — SEMI-ANONYMOUS: no company name shown */}
        <div className="bg-white rounded-xl shadow-card p-8 mb-6">
          <div className="flex items-start gap-6">
            <div className="w-20 h-20 rounded-xl bg-neutral-100 flex items-center justify-center flex-shrink-0">
              {profile.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.logo_url} alt="Company logo" className="w-20 h-20 rounded-xl object-cover" />
              ) : (
                <span className="text-3xl text-neutral-400">&#127970;</span>
              )}
            </div>
            <div className="flex-1">
              {/* Company name intentionally hidden — platform protection */}
              <div className="flex items-center gap-3 mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                  &#10003; Verified Company
                </span>
                {profile.industry && (
                  <span className="inline-flex items-center px-3 py-1 bg-neutral-100 text-neutral-600 rounded-full text-sm">
                    {profile.industry}
                  </span>
                )}
              </div>
              <p className="text-neutral-500 text-sm">Member since {joinedYear}</p>
            </div>
          </div>

          {profile.description && (
            <p className="mt-6 text-neutral-700 leading-relaxed">{profile.description}</p>
          )}
        </div>

        {/* Activity stats — no identifying info */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-card p-6 text-center">
            <p className="text-3xl font-bold text-heading">{profile.job_postings_count}</p>
            <p className="text-sm text-neutral-600 mt-1">Jobs Posted</p>
          </div>
          <div className="bg-white rounded-xl shadow-card p-6 text-center">
            <p className="text-3xl font-bold text-heading">{profile.hires_count}</p>
            <p className="text-sm text-neutral-600 mt-1">Successful Hires</p>
          </div>
        </div>

        {/* Privacy notice */}
        <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-4">
          <p className="text-sm text-secondary">
            <strong>Platform Protection:</strong> Company identity details are kept private to ensure all hiring happens through FreelanceHub. Contact is established only after a successful match.
          </p>
        </div>
      </main>
    </div>
  )
}
