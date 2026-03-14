import { createClient } from '@/lib/supabase/server'
import { FreelancerProfileForm } from '@/components/freelancer/FreelancerProfileForm'
import type { FreelancerProfile } from '@freelancehub/database'
import { redirect } from 'next/navigation'

export default async function FreelancerProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single() as { data: FreelancerProfile | null, error: unknown }

  return (
    <div className="min-h-screen bg-neutral-50 py-10">
      <div className="max-w-2xl mx-auto px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-heading">Complete your freelancer profile</h1>
          <p className="text-neutral-600 mt-1">
            {profile?.is_profile_complete ? 'Update your profile information.' : 'Fill in your name and at least one skill to access your dashboard.'}
          </p>
        </div>
        <FreelancerProfileForm initialProfile={profile} />
      </div>
    </div>
  )
}
