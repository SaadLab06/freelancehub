import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, KycSubmission } from '@freelancehub/database'
import Link from 'next/link'

export default async function FreelancerDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('full_name, username, skills, hourly_rate, availability, is_profile_complete, is_kyc_verified')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'full_name' | 'username' | 'skills' | 'hourly_rate' | 'availability' | 'is_profile_complete' | 'is_kyc_verified'> | null, error: unknown }

  // Gate: if profile not complete, redirect to profile completion
  if (!profile?.is_profile_complete) {
    redirect('/freelancer/profile')
  }

  // Fetch KYC submission status for the dashboard card
  const { data: kycSubmission } = await supabase
    .from('kyc_submissions')
    .select('status')
    .eq('freelancer_id', user.id)
    .single() as { data: Pick<KycSubmission, 'status'> | null, error: unknown }

  const kycStatus = kycSubmission?.status ?? null

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            {profile.is_kyc_verified && (
              <Link href={`/freelancers/${profile.username}`} className="text-sm text-neutral-600 hover:text-secondary">
                View Profile
              </Link>
            )}
            <form action="/logout" method="POST">
              <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
            </form>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-heading">Welcome, {profile.full_name}</h1>
          <p className="text-neutral-600 mt-1">Your freelancer dashboard</p>
        </div>

        {/* KYC Status Card — prominent inline card */}
        <KycStatusCard kycStatus={kycStatus} isVerified={profile.is_kyc_verified} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <div className="bg-white rounded-xl shadow-card p-6">
            <p className="text-sm text-neutral-600 font-medium">Availability</p>
            <p className="text-xl font-bold mt-2 capitalize"
              style={{ color: profile.availability === 'available' ? '#5BBB7B' : '#6B7280' }}>
              {profile.availability === 'available' ? 'Available' : 'Not Available'}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-card p-6">
            <p className="text-sm text-neutral-600 font-medium">Skills</p>
            <p className="text-xl font-bold text-heading mt-2">{profile.skills.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-card p-6">
            <p className="text-sm text-neutral-600 font-medium">Hourly Rate</p>
            <p className="text-xl font-bold text-heading mt-2">
              {profile.hourly_rate ? `$${profile.hourly_rate}/hr` : 'Not set'}
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

// KYC Status Card — inline component (will be extracted to KycStatusCard.tsx in Plan 02-04)
function KycStatusCard({
  kycStatus,
  isVerified,
}: {
  kycStatus: KycSubmission['status'] | null
  isVerified: boolean
}) {
  if (isVerified || kycStatus === 'approved') {
    return (
      <div className="bg-white rounded-xl shadow-card p-5 border-l-4 border-green-500 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-heading">Identity Verified</p>
            <p className="text-sm text-neutral-500">Your identity has been verified</p>
          </div>
        </div>
      </div>
    )
  }

  if (kycStatus === 'pending_review') {
    return (
      <div className="bg-white rounded-xl shadow-card p-5 border-l-4 border-blue-400 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-heading">Verification in Progress</p>
            <p className="text-sm text-neutral-500">Our team is reviewing your documents (1-2 business days)</p>
          </div>
        </div>
      </div>
    )
  }

  if (kycStatus === 'rejected' || kycStatus === 'more_info_requested') {
    return (
      <div className="bg-white rounded-xl shadow-card p-5 border-l-4 border-orange-400 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-heading">Action Required</p>
            <p className="text-sm text-neutral-500">
              {kycStatus === 'rejected'
                ? 'Your verification was rejected. Please resubmit with the correct documents.'
                : 'Additional information is needed to verify your identity.'}
            </p>
          </div>
        </div>
        <Link
          href="/freelancer/kyc"
          className="flex-shrink-0 ml-4 px-4 py-2 bg-orange-500 text-white rounded font-semibold text-sm hover:bg-orange-600 transition-colors"
        >
          Fix Now
        </Link>
      </div>
    )
  }

  if (kycStatus === 'draft') {
    return (
      <div className="bg-white rounded-xl shadow-card p-5 border-l-4 border-yellow-400 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-heading">Continue Your Verification</p>
            <p className="text-sm text-neutral-500">You have a verification in progress — resume where you left off.</p>
          </div>
        </div>
        <Link
          href="/freelancer/kyc"
          className="flex-shrink-0 ml-4 px-4 py-2 bg-primary text-white rounded font-semibold text-sm hover:bg-primary-dark transition-colors"
        >
          Continue
        </Link>
      </div>
    )
  }

  // Not started
  return (
    <div className="bg-white rounded-xl shadow-card p-5 border-l-4 border-primary flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
          <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
          </svg>
        </div>
        <div>
          <p className="font-semibold text-heading">Complete your identity verification</p>
          <p className="text-sm text-neutral-500">Verify your identity to apply to jobs and unlock all features.</p>
        </div>
      </div>
      <Link
        href="/freelancer/kyc"
        className="flex-shrink-0 ml-4 px-4 py-2 bg-primary text-white rounded font-semibold text-sm hover:bg-primary-dark transition-colors"
      >
        Start Verification
      </Link>
    </div>
  )
}
