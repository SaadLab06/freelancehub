import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { JobForm } from '@/components/jobs/JobForm'
import Link from 'next/link'
import type { CompanyProfile, JobListing, ScreeningQuestion } from '@freelancehub/database'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditJobPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('company_profiles')
    .select('id, is_profile_complete')
    .eq('user_id', user.id)
    .single() as { data: Pick<CompanyProfile, 'id' | 'is_profile_complete'> | null, error: unknown }

  if (!profile?.is_profile_complete) {
    redirect('/company/profile')
  }

  // Fetch job (must belong to this company)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobQuery = supabase.from('job_listings') as any
  const { data: job } = await jobQuery
    .select('*, screening_questions(*)')
    .eq('id', id)
    .eq('company_id', profile.id)
    .single() as { data: (JobListing & { screening_questions: ScreeningQuestion[] }) | null, error: unknown }

  if (!job) notFound()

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
          <h1 className="text-3xl font-bold text-heading mt-3">Edit Job</h1>
          <p className="text-neutral-600 mt-1">
            Update the details for <span className="font-medium">{job.title}</span>
          </p>
        </div>

        <JobForm mode="edit" initialJob={job} />
      </main>
    </div>
  )
}
