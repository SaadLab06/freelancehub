import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import FreelancerSearchPage from '@/components/freelancers/FreelancerSearchPage'

export const metadata: Metadata = {
  title: 'Find Freelancers — FreelanceHub',
  description: 'Browse KYC-verified Maghreb freelancers. Filter by skills, availability, and rate to find the perfect match for your project.',
}

interface FreelancersPageProps {
  searchParams: Promise<Record<string, string>>
}

export default async function FreelancersPage({ searchParams }: FreelancersPageProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const params = await searchParams

  // Extract initial filter state from URL search params (for SSR + shareable URLs)
  const initialQuery = params.q ?? ''
  const initialSkills = params.skills ? params.skills.split(',').filter(Boolean) : []
  const initialAvailability = params.availability ?? 'all'
  const initialRateMin = params.rate_min ?? ''
  const initialRateMax = params.rate_max ?? ''
  const initialSort = params.sort ?? 'newest'

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-secondary">FreelanceHub</Link>
          <div className="flex items-center gap-4">
            <Link href="/jobs" className="text-sm text-neutral-600 hover:text-secondary">Jobs</Link>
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

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-heading">Find Freelancers</h1>
          <p className="text-neutral-600 mt-1">Browse KYC-verified freelancers ready to work on your project</p>
        </div>

        <FreelancerSearchPage
          initialQuery={initialQuery}
          initialSkills={initialSkills}
          initialAvailability={initialAvailability}
          initialRateMin={initialRateMin}
          initialRateMax={initialRateMax}
          initialSort={initialSort}
        />
      </main>
    </div>
  )
}
