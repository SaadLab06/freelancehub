import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CompanyJobDashboard } from '@/components/jobs/CompanyJobDashboard'
import Link from 'next/link'
import type { CompanyProfile } from '@freelancehub/database'

export default async function CompanyJobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('company_profiles')
    .select('is_profile_complete, company_name')
    .eq('user_id', user.id)
    .single() as { data: Pick<CompanyProfile, 'is_profile_complete' | 'company_name'> | null, error: unknown }

  if (!profile?.is_profile_complete) {
    redirect('/company/profile')
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            <Link href="/company/dashboard" className="text-sm text-neutral-600 hover:text-secondary">Dashboard</Link>
            <form action="/logout" method="POST">
              <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
            </form>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-heading">Job Postings</h1>
            <p className="text-neutral-600 mt-1">Manage your job listings</p>
          </div>
          <Link href="/company/jobs/new">
            <span className="inline-flex items-center justify-center font-semibold rounded transition-all duration-200 bg-primary text-white hover:bg-primary-dark shadow-sm px-5 py-2.5 text-sm">
              + Post a Job
            </span>
          </Link>
        </div>

        <CompanyJobDashboard />
      </main>
    </div>
  )
}
