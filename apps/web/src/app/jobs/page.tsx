import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile } from '@freelancehub/database'
import KycGateBanner, { KycGateApplyButton } from '@/components/jobs/KycGateBanner'

// Placeholder job data — real data will be fetched from DB in Phase 3
const PLACEHOLDER_JOBS = [
  {
    id: '1',
    title: 'Senior React Developer',
    company: 'TechCorp',
    budget: '$80–120/hr',
    type: 'Remote',
    typeBadgeColor: 'bg-blue-100 text-blue-700',
    skills: ['React', 'TypeScript', 'Node.js'],
    description: 'We are looking for an experienced React developer to join our team and build scalable web applications.',
  },
  {
    id: '2',
    title: 'Full-Stack Engineer',
    company: 'StartupABC',
    budget: '$60–90/hr',
    type: 'Hybrid',
    typeBadgeColor: 'bg-purple-100 text-purple-700',
    skills: ['Next.js', 'PostgreSQL', 'Tailwind CSS'],
    description: 'Join our fast-growing startup as a full-stack engineer. You will work on the entire product lifecycle.',
  },
  {
    id: '3',
    title: 'DevOps Engineer',
    company: 'CloudSystems',
    budget: '$90–130/hr',
    type: 'Remote',
    typeBadgeColor: 'bg-blue-100 text-blue-700',
    skills: ['Docker', 'Kubernetes', 'AWS'],
    description: 'Help us scale our infrastructure. Strong experience with containerization and cloud platforms required.',
  },
  {
    id: '4',
    title: 'UI/UX Designer',
    company: 'DesignStudio',
    budget: '$50–70/hr',
    type: 'On-site',
    typeBadgeColor: 'bg-green-100 text-green-700',
    skills: ['Figma', 'User Research', 'Prototyping'],
    description: 'Create beautiful, user-centered designs for our clients across various industries.',
  },
]

export default async function JobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Determine if current user is an unverified freelancer
  let isFreelancer = false
  let isKycVerified = false

  if (user) {
    const { data: profile } = await supabase
      .from('freelancer_profiles')
      .select('is_kyc_verified')
      .eq('user_id', user.id)
      .single() as { data: Pick<FreelancerProfile, 'is_kyc_verified'> | null, error: unknown }

    if (profile !== null) {
      isFreelancer = true
      isKycVerified = profile.is_kyc_verified
    }
  }

  const showKycGate = isFreelancer && !isKycVerified

  return (
    <div className="min-h-screen bg-neutral-50">
      <nav className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-secondary">FreelanceHub</span>
          <div className="flex items-center gap-4">
            {user ? (
              <form action="/logout" method="POST">
                <button type="submit" className="text-sm text-neutral-600 hover:text-secondary">Logout</button>
              </form>
            ) : (
              <a href="/auth/login" className="text-sm text-neutral-600 hover:text-secondary">Login</a>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-heading">Job Listings</h1>
          <p className="text-neutral-600 mt-1">Browse available opportunities</p>
        </div>

        {/* KYC Gate Banner — shown only to unverified freelancers */}
        {showKycGate && (
          <div className="mb-6">
            <KycGateBanner />
          </div>
        )}

        {/* Job cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PLACEHOLDER_JOBS.map(job => (
            <div key={job.id} className="bg-white rounded-xl shadow-card p-6 flex flex-col gap-4">
              {/* Job header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-heading text-lg leading-tight">{job.title}</h2>
                  <p className="text-sm text-neutral-500 mt-0.5">{job.company}</p>
                </div>
                <span className={`flex-shrink-0 text-xs font-medium px-2.5 py-1 rounded-full ${job.typeBadgeColor}`}>
                  {job.type}
                </span>
              </div>

              {/* Description */}
              <p className="text-sm text-neutral-600 line-clamp-2">{job.description}</p>

              {/* Skills tags */}
              <div className="flex flex-wrap gap-2">
                {job.skills.map(skill => (
                  <span key={skill} className="text-xs bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-full">
                    {skill}
                  </span>
                ))}
              </div>

              {/* Footer: budget + apply button */}
              <div className="flex items-center justify-between mt-auto pt-3 border-t border-neutral-100">
                <span className="text-sm font-semibold text-heading">{job.budget}</span>
                {/* Only show apply button for freelancers (verified or not) */}
                {isFreelancer && (
                  <KycGateApplyButton isKycVerified={isKycVerified} />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Phase 3 notice */}
        <p className="mt-8 text-center text-sm text-neutral-400">
          Real job listings with search and filters are coming in Phase 3.
        </p>
      </main>
    </div>
  )
}
