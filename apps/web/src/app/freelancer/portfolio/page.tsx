import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, PortfolioProject, PortfolioAttachment } from '@freelancehub/database'
import PortfolioManager from '@/components/portfolio/PortfolioManager'

type ProjectWithAttachments = PortfolioProject & { portfolio_attachments: PortfolioAttachment[] }

export const metadata = {
  title: 'My Portfolio | FreelanceHub',
}

export default async function FreelancerPortfolioPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Verify freelancer role and fetch profile
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('id, full_name, skills, is_profile_complete')
    .eq('user_id', user.id)
    .single() as {
      data: Pick<FreelancerProfile, 'id' | 'full_name' | 'skills' | 'is_profile_complete'> | null
      error: unknown
    }

  if (!profile) redirect('/auth/login')
  if (!profile.is_profile_complete) redirect('/freelancer/profile')

  // Fetch portfolio projects with attachments
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectQuery = supabase.from('portfolio_projects') as any
  const { data: projects } = await projectQuery
    .select('*, portfolio_attachments(*)')
    .eq('freelancer_id', user.id)
    .order('sort_order', { ascending: true }) as {
      data: ProjectWithAttachments[] | null
      error: unknown
    }

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            <Link href="/freelancer/dashboard" className="text-sm text-neutral-600 hover:text-secondary">
              Dashboard
            </Link>
            <Link href="/freelancer/profile" className="text-sm text-neutral-600 hover:text-secondary">
              Profile
            </Link>
            <form action="/logout" method="POST">
              <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
            </form>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        <PortfolioManager
          initialProjects={projects ?? []}
          freelancerSkills={profile.skills ?? []}
        />
      </main>
    </div>
  )
}
