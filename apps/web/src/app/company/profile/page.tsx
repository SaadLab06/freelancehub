import { createClient } from '@/lib/supabase/server'
import { CompanyProfileForm } from '@/components/company/CompanyProfileForm'
import type { CompanyProfile } from '@freelancehub/database'
import { redirect } from 'next/navigation'

export default async function CompanyProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('company_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single() as { data: CompanyProfile | null, error: unknown }

  return (
    <div className="min-h-screen bg-neutral-50 py-10">
      <div className="max-w-2xl mx-auto px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-heading">Complete your company profile</h1>
          <p className="text-neutral-600 mt-1">
            {profile?.is_profile_complete ? 'Update your company information.' : 'Fill in the required fields to access your dashboard.'}
          </p>
        </div>
        <CompanyProfileForm initialProfile={profile} />
      </div>
    </div>
  )
}
