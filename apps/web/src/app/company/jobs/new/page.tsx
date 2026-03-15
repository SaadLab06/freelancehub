import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { JobForm } from '@/components/jobs/JobForm'
import Link from 'next/link'
import type { CompanyProfile } from '@freelancehub/database'

export default async function NewJobPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('company_profiles')
    .select('is_profile_complete')
    .eq('user_id', user.id)
    .single() as { data: Pick<CompanyProfile, 'is_profile_complete'> | null, error: unknown }

  if (!profile?.is_profile_complete) {
    redirect('/company/profile')
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            <Link href="/company/jobs" className="text-sm text-neutral-600 hover:text-secondary">My Jobs</Link>
            <form action="/logout" method="POST">
              <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
            </form>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <Link href="/company/jobs" className="text-sm text-primary hover:underline">&larr; Back to jobs</Link>
          <h1 className="text-3xl font-bold text-heading mt-3">Post a New Job</h1>
          <p className="text-neutral-600 mt-1">Fill in the details below to create your job listing.</p>
        </div>

        <JobForm mode="create" />
      </main>
    </div>
  )
}
