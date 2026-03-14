import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { CompanyProfile } from '@freelancehub/database'
import Link from 'next/link'

export default async function CompanyDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('company_profiles')
    .select('company_name, siret, is_profile_complete, slug, job_postings_count, hires_count')
    .eq('user_id', user.id)
    .single() as { data: Pick<CompanyProfile, 'company_name' | 'siret' | 'is_profile_complete' | 'slug' | 'job_postings_count' | 'hires_count'> | null, error: unknown }

  // Gate: if profile not complete, redirect to profile completion
  if (!profile?.is_profile_complete) {
    redirect('/company/profile')
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            <Link href={`/companies/${profile.slug}`} className="text-sm text-neutral-600 hover:text-secondary">
              View Profile
            </Link>
            <form action="/auth/logout" method="POST">
              <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
            </form>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-heading">Welcome back</h1>
          <p className="text-neutral-600 mt-1">Your company dashboard</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-card p-6">
            <p className="text-sm text-neutral-600 font-medium">Active Job Postings</p>
            <p className="text-3xl font-bold text-heading mt-2">{profile.job_postings_count}</p>
          </div>
          <div className="bg-white rounded-xl shadow-card p-6">
            <p className="text-sm text-neutral-600 font-medium">Total Hires</p>
            <p className="text-3xl font-bold text-heading mt-2">{profile.hires_count}</p>
          </div>
          <div className="bg-white rounded-xl shadow-card p-6 border-2 border-primary">
            <p className="text-sm text-primary font-medium">Profile Status</p>
            <p className="text-lg font-bold text-heading mt-2">Complete</p>
            <Link href="/company/profile" className="text-sm text-primary hover:underline mt-1 inline-block">Edit profile</Link>
          </div>
        </div>
      </main>
    </div>
  )
}
