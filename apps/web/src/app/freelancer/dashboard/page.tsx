import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile } from '@freelancehub/database'
import Link from 'next/link'

export default async function FreelancerDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('full_name, username, skills, hourly_rate, availability, is_profile_complete, is_kyc_verified')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'full_name' | 'username' | 'skills' | 'hourly_rate' | 'availability' | 'is_profile_complete' | 'is_kyc_verified'> | null, error: unknown }

  // Gate: if profile not complete, redirect to profile completion
  if (!profile?.is_profile_complete) {
    redirect('/freelancer/profile')
  }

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
            <form action="/auth/logout" method="POST">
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
          <div className={`bg-white rounded-xl shadow-card p-6 border-2 ${profile.is_kyc_verified ? 'border-primary' : 'border-yellow-400'}`}>
            <p className="text-sm font-medium" style={{ color: profile.is_kyc_verified ? '#5BBB7B' : '#D97706' }}>KYC Status</p>
            <p className="text-lg font-bold text-heading mt-2">{profile.is_kyc_verified ? 'Verified' : 'Pending'}</p>
            {!profile.is_kyc_verified && (
              <p className="text-xs text-yellow-600 mt-1">Complete KYC to apply to jobs</p>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
