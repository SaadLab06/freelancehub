import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { KycDocument, KycSubmission, User } from '@freelancehub/database'
import { KycWizard } from '@/components/freelancer/KycWizard'

export default async function FreelancerKycPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Check role — only freelancers can access KYC
  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single() as { data: Pick<User, 'role'> | null, error: unknown }

  if (!userData) redirect('/auth/login')
  if (userData.role === 'company') redirect('/company/dashboard')
  if (userData.role === 'admin') redirect('/')

  // Fetch current KYC status
  const { data: submission } = await supabase
    .from('kyc_submissions')
    .select('*')
    .eq('freelancer_id', user.id)
    .single() as { data: KycSubmission | null, error: unknown }

  const { data: documents } = submission
    ? await supabase
        .from('kyc_documents')
        .select('*')
        .eq('submission_id', submission.id) as { data: KycDocument[] | null, error: unknown }
    : { data: [] as KycDocument[] }

  // Approved state — show success message
  if (submission?.status === 'approved') {
    return (
      <div className="min-h-screen bg-neutral-50">
        <nav className="bg-white border-b border-neutral-200 px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <Link href="/freelancer/dashboard" className="text-sm text-neutral-600 hover:text-secondary flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Dashboard
            </Link>
          </div>
        </nav>
        <main className="max-w-3xl mx-auto px-6 py-12">
          <div className="bg-white rounded-xl shadow-card p-10 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <svg className="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-heading mb-2">Your identity is verified</h1>
            <p className="text-neutral-600 mb-6">You can now apply to jobs and access all freelancer features.</p>
            <Link
              href="/freelancer/dashboard"
              className="inline-flex items-center justify-center px-6 py-3 bg-primary text-white rounded font-semibold hover:bg-primary-dark transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/freelancer/dashboard" className="text-sm text-neutral-600 hover:text-secondary flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Dashboard
          </Link>
          <span className="text-sm font-medium text-neutral-500">Identity Verification</span>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-heading">Identity Verification</h1>
          <p className="text-neutral-600 mt-1">
            Upload your national ID and a selfie to verify your identity. This is required to apply to jobs.
          </p>
        </div>
        <KycWizard
          initialSubmission={submission}
          initialDocuments={documents || []}
        />
      </main>
    </div>
  )
}
