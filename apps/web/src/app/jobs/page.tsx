import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile } from '@freelancehub/database'
import KycGateBanner from '@/components/jobs/KycGateBanner'
import JobBoard from '@/components/jobs/JobBoard'
import Link from 'next/link'

export const metadata = {
  title: 'Job Board — FreelanceHub',
  description: 'Browse available jobs from top companies. Find fixed-price, hourly, and monthly contract opportunities.',
}

interface JobsPageProps {
  searchParams: Promise<Record<string, string>>
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const params = await searchParams

  // Determine if current user is an unverified freelancer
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

  // Extract initial filter state from URL search params
  const initialQuery = params.q ?? ''
  const initialFilters = {
    type: params.type ?? 'all',
    skills: params.skills ? params.skills.split(',').filter(Boolean) : [],
    country: params.country ?? '',
    budgetMin: params.budget_min ?? '',
    budgetMax: params.budget_max ?? '',
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                {isFreelancer && (
                  <Link href="/freelancer/bookmarks" className="text-sm text-neutral-600 hover:text-secondary">
                    Saved Jobs
                  </Link>
                )}
                <form action="/logout" method="POST">
                  <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
                </form>
              </>
            ) : (
              <Link href="/login" className="text-sm text-neutral-600 hover:text-secondary">Login</Link>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-heading">Job Board</h1>
          <p className="text-neutral-600 mt-1">Browse available opportunities</p>
        </div>

        {/* KYC Gate Banner — shown only to unverified freelancers */}
        {showKycGate && (
          <div className="mb-6">
            <KycGateBanner />
          </div>
        )}

        <JobBoard
          isFreelancer={isFreelancer}
          isKycVerified={isKycVerified}
          initialQuery={initialQuery}
          initialFilters={initialFilters}
        />
      </main>
    </div>
  )
}
