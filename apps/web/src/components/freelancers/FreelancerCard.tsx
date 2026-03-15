import Link from 'next/link'

export interface FreelancerResult {
  id: string
  user_id: string
  full_name: string
  username: string
  country: string
  skills: string[]
  hourly_rate: number | null
  bio: string | null
  avatar_url: string | null
  availability: string
  rating: null
  portfolio_count: number
  created_at: string
}

interface FreelancerCardProps {
  freelancer: FreelancerResult
}

const MAX_SKILLS = 5

export default function FreelancerCard({ freelancer }: FreelancerCardProps) {
  const initials = freelancer.full_name
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const visibleSkills = freelancer.skills.slice(0, MAX_SKILLS)
  const extraSkillsCount = freelancer.skills.length - visibleSkills.length

  return (
    <Link href={`/freelancers/${freelancer.username}`} className="block group">
      <div className="bg-white rounded-xl shadow-card px-6 py-5 hover:shadow-md transition-shadow border border-transparent group-hover:border-secondary/20">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-full bg-neutral-100 flex-shrink-0 overflow-hidden">
            {freelancer.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={freelancer.avatar_url}
                alt={freelancer.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-lg font-semibold text-neutral-500 bg-neutral-100">
                {initials}
              </div>
            )}
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-semibold text-heading text-base leading-tight group-hover:text-secondary transition-colors">
                  {freelancer.full_name}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">{freelancer.country}</p>
              </div>

              {/* Right side: rate + availability */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Availability badge */}
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                  freelancer.availability === 'available'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-neutral-100 text-neutral-500'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    freelancer.availability === 'available' ? 'bg-green-500' : 'bg-neutral-400'
                  }`} />
                  {freelancer.availability === 'available' ? 'Available' : 'Not Available'}
                </span>

                {/* Hourly rate */}
                {freelancer.hourly_rate !== null && (
                  <span className="text-sm font-bold text-secondary">
                    €{freelancer.hourly_rate}/hr
                  </span>
                )}
              </div>
            </div>

            {/* Bio preview */}
            {freelancer.bio && (
              <p className="text-sm text-neutral-600 mt-2 leading-relaxed line-clamp-2">
                {freelancer.bio}
              </p>
            )}

            {/* Skills + portfolio count row */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {visibleSkills.map(skill => (
                <span
                  key={skill}
                  className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
              {extraSkillsCount > 0 && (
                <span className="px-2.5 py-0.5 bg-neutral-100 text-neutral-400 rounded-full text-xs font-medium">
                  +{extraSkillsCount} more
                </span>
              )}

              {/* Portfolio count */}
              {freelancer.portfolio_count > 0 && (
                <span className="ml-auto text-xs text-neutral-400 flex-shrink-0">
                  {freelancer.portfolio_count} project{freelancer.portfolio_count !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
