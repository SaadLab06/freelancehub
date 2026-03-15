import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, PortfolioProject, PortfolioAttachment } from '@freelancehub/database'
import type { Metadata } from 'next'
import PortfolioGallery from '@/components/portfolio/PortfolioGallery'

type ProjectWithAttachments = PortfolioProject & { portfolio_attachments: PortfolioAttachment[] }

interface Props {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('full_name, bio, is_kyc_verified')
    .eq('username', username)
    .single() as { data: Pick<FreelancerProfile, 'full_name' | 'bio' | 'is_kyc_verified'> | null, error: unknown }

  if (!profile?.is_kyc_verified) {
    return { title: 'Freelancer Profile | FreelanceHub' }
  }
  return {
    title: `${profile.full_name} | FreelanceHub Freelancer`,
    description: profile.bio?.slice(0, 160) || `View ${profile.full_name}'s verified freelancer profile on FreelanceHub.`,
  }
}

export default async function FreelancerPublicProfilePage({ params }: Props) {
  const { username } = await params
  const supabase = await createClient()

  const { data: { user: currentUser } } = await supabase.auth.getUser()

  const { data: profile, error } = await supabase
    .from('freelancer_profiles')
    .select('id, user_id, full_name, username, country, skills, hourly_rate, bio, avatar_url, availability, is_kyc_verified, created_at')
    .eq('username', username)
    .single() as { data: Pick<FreelancerProfile, 'id' | 'user_id' | 'full_name' | 'username' | 'country' | 'skills' | 'hourly_rate' | 'bio' | 'avatar_url' | 'availability' | 'is_kyc_verified' | 'created_at'> | null, error: unknown }

  if (error || !profile) notFound()

  // KYC gate: if not verified, only the profile owner can see a preview
  if (!profile.is_kyc_verified) {
    if (!currentUser || currentUser.id !== profile.user_id) {
      // Non-owner gets redirected (403 behavior)
      redirect('/')
    }
    // Owner sees their own private preview with a banner
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="bg-yellow-50 border-b border-yellow-200 px-6 py-3">
          <p className="text-sm text-yellow-800 text-center">
            <strong>KYC Required:</strong> Your profile is private until you complete identity verification. Only you can see this preview.
          </p>
        </div>
        <FreelancerProfileView profile={profile} portfolioProjects={[]} />
      </div>
    )
  }

  // Fetch portfolio projects with attachments for verified profiles
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectQuery = supabase.from('portfolio_projects') as any
  const { data: portfolioProjects } = await projectQuery
    .select('*, portfolio_attachments(*)')
    .eq('freelancer_id', profile.user_id)
    .order('sort_order', { ascending: true }) as {
      data: ProjectWithAttachments[] | null
      error: unknown
    }

  return (
    <div className="min-h-screen bg-neutral-50">
      <FreelancerProfileView
        profile={profile}
        portfolioProjects={portfolioProjects ?? []}
      />
    </div>
  )
}

// Inline component to avoid another file for this plan's scope
function FreelancerProfileView({ profile, portfolioProjects }: {
  profile: {
    full_name: string; username: string; country: string; skills: string[] | null;
    hourly_rate: string | number | null; bio: string | null; avatar_url: string | null;
    availability: string | null; is_kyc_verified: boolean | null; created_at: Date | string | null;
  };
  portfolioProjects: ProjectWithAttachments[];
}) {
  const created = profile.created_at
  const joinedYear = created instanceof Date
    ? created.getFullYear()
    : created ? new Date(created).getFullYear() : new Date().getFullYear()

  return (
    <>
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Profile header */}
        <div className="bg-white rounded-xl shadow-card p-8 mb-6">
          <div className="flex items-start gap-6">
            <div className="w-20 h-20 rounded-full bg-neutral-100 flex-shrink-0 overflow-hidden">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl text-neutral-400">
                  {profile.full_name[0]?.toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-heading">{profile.full_name}</h1>
                {profile.is_kyc_verified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-primary/10 text-primary rounded-full text-xs font-medium">
                    KYC Verified
                  </span>
                )}
              </div>
              <p className="text-neutral-600 text-sm">{profile.country} · Member since {joinedYear}</p>
              <div className="flex items-center gap-4 mt-3">
                {profile.hourly_rate && (
                  <span className="text-lg font-bold text-secondary">€{profile.hourly_rate}/hr</span>
                )}
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                  profile.availability === 'available'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-neutral-100 text-neutral-600'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${profile.availability === 'available' ? 'bg-green-500' : 'bg-neutral-400'}`} />
                  {profile.availability === 'available' ? 'Available' : 'Not Available'}
                </span>
              </div>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-6 text-neutral-700 leading-relaxed">{profile.bio}</p>
          )}
        </div>

        {/* Skills */}
        {(profile.skills ?? []).length > 0 && (
          <div className="bg-white rounded-xl shadow-card p-6 mb-6">
            <h2 className="font-bold text-heading mb-4">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {(profile.skills ?? []).map(skill => (
                <span key={skill} className="px-3 py-1.5 bg-neutral-100 text-neutral-700 rounded-full text-sm font-medium">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Portfolio gallery — only shown if freelancer has projects */}
        {portfolioProjects.length > 0 && (
          <div className="bg-white rounded-xl shadow-card p-6 mb-6">
            <PortfolioGallery projects={portfolioProjects} />
          </div>
        )}
      </main>
    </>
  )
}
