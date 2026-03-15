import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, KycDocument, KycSubmission } from '@freelancehub/database'
import Link from 'next/link'
import KycStatusCard from '@/components/freelancer/KycStatusCard'
import NotificationBell from '@/components/ui/NotificationBell'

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
    .select('*')
    .eq('freelancer_id', user.id)
    .single() as { data: KycSubmission | null, error: unknown }

  // Fetch KYC documents (needed for more_info_requested flagged items display)
  const { data: kycDocuments } = kycSubmission
    ? await supabase
        .from('kyc_documents')
        .select('*')
        .eq('submission_id', kycSubmission.id) as { data: KycDocument[] | null, error: unknown }
    : { data: null }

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
            {/* Notification bell — shows unread KYC status notifications */}
            <NotificationBell />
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

        {/* KYC Status Card — prominent at top of dashboard */}
        <KycStatusCard
          submission={kycSubmission}
          documents={kycDocuments ?? []}
        />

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
            <p className="text-xl font-bold text-heading mt-2">{(profile.skills ?? []).length}</p>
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
