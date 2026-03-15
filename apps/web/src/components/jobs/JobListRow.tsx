'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { JobListing, ScreeningQuestion } from '@freelancehub/database'
import JobDetail from './JobDetail'

interface JobListRowProps {
  job: JobListing & {
    company_name: string
    company_logo_url: string | null
    company_slug: string
    screening_questions_count?: number
    screening_questions?: ScreeningQuestion[]
  }
  isFreelancer: boolean
  isKycVerified: boolean
  initialBookmarked?: boolean
}

function formatRelativeDate(dateString: Date | string | null): string {
  if (!dateString) return ''
  const date = dateString instanceof Date ? dateString : new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return '1 day ago'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 14) return '1 week ago'
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 60) return '1 month ago'
  return `${Math.floor(diffDays / 30)} months ago`
}

function getBudgetSummary(job: JobListing): string {
  if (job.job_type === 'fixed_price' && job.budget_amount) {
    return `$${job.budget_amount.toLocaleString()} fixed`
  }
  if (job.job_type === 'hourly') {
    if (job.hourly_rate_min && job.hourly_rate_max) {
      return `$${job.hourly_rate_min}–$${job.hourly_rate_max}/hr`
    }
    if (job.hourly_rate_min) return `From $${job.hourly_rate_min}/hr`
    if (job.hourly_rate_max) return `Up to $${job.hourly_rate_max}/hr`
  }
  if (job.job_type === 'monthly_salary' && job.monthly_rate) {
    return `$${job.monthly_rate.toLocaleString()}/mo`
  }
  return ''
}

function getJobTypeBadge(jobType: string): { label: string; className: string } {
  switch (jobType) {
    case 'fixed_price':
      return { label: 'Fixed Price', className: 'bg-blue-100 text-blue-700' }
    case 'hourly':
      return { label: 'Hourly', className: 'bg-purple-100 text-purple-700' }
    case 'monthly_salary':
      return { label: 'Monthly', className: 'bg-green-100 text-green-700' }
    default:
      return { label: jobType, className: 'bg-neutral-100 text-neutral-600' }
  }
}

export default function JobListRow({ job, isFreelancer, isKycVerified, initialBookmarked = false }: JobListRowProps) {
  const [expanded, setExpanded] = useState(false)
  const [bookmarked, setBookmarked] = useState(initialBookmarked)
  const [bookmarkLoading, setBookmarkLoading] = useState(false)
  const router = useRouter()

  const badge = getJobTypeBadge(job.job_type)
  const budgetSummary = getBudgetSummary(job)
  const relativeDate = formatRelativeDate(job.published_at)
  const displaySkills = (job.skills ?? []).slice(0, 4)

  async function handleBookmark(e: React.MouseEvent) {
    e.stopPropagation()

    if (!isFreelancer) {
      router.push('/login')
      return
    }

    setBookmarkLoading(true)
    try {
      const res = await fetch(`/api/jobs/${job.slug}/bookmark`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json() as { bookmarked: boolean }
        setBookmarked(data.bookmarked)
      }
    } catch {
      // Silently fail — bookmark is non-critical
    } finally {
      setBookmarkLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-card overflow-hidden">
      {/* Row header — clickable to expand */}
      <button
        type="button"
        onClick={() => setExpanded(prev => !prev)}
        className="w-full text-left px-6 py-4 hover:bg-neutral-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-4">
          {/* Company logo */}
          {job.company_logo_url ? (
            <img
              src={job.company_logo_url}
              alt={`${job.company_name} logo`}
              className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-neutral-200"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0 border border-neutral-200">
              <span className="text-sm font-bold text-neutral-400">
                {job.company_name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* Main info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-semibold text-heading leading-tight truncate">{job.title}</h2>
                <p className="text-sm text-neutral-500 mt-0.5 truncate">{job.company_name}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Type badge */}
                <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${badge.className}`}>
                  {badge.label}
                </span>
                {/* Expand chevron */}
                <svg
                  className={`w-4 h-4 text-neutral-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            {/* Row details: budget, skills, date */}
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {budgetSummary && (
                <span className="text-sm font-semibold text-heading">{budgetSummary}</span>
              )}
              {displaySkills.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  {displaySkills.map(skill => (
                    <span key={skill} className="text-xs bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-full">
                      {skill}
                    </span>
                  ))}
                  {(job.skills ?? []).length > 4 && (
                    <span className="text-xs text-neutral-400">+{(job.skills ?? []).length - 4} more</span>
                  )}
                </div>
              )}
              {relativeDate && (
                <span className="text-xs text-neutral-400 ml-auto">{relativeDate}</span>
              )}
            </div>
          </div>

          {/* Bookmark button */}
          <button
            type="button"
            onClick={handleBookmark}
            disabled={bookmarkLoading}
            className={`flex-shrink-0 p-2 rounded-lg transition-colors ${
              bookmarked
                ? 'text-amber-500 hover:text-amber-600'
                : 'text-neutral-300 hover:text-neutral-500'
            } ${bookmarkLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={bookmarked ? 'Remove bookmark' : 'Save job'}
          >
            <svg
              className="w-5 h-5"
              fill={bookmarked ? 'currentColor' : 'none'}
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </button>
        </div>
      </button>

      {/* Inline expanded detail */}
      {expanded && (
        <div className="border-t border-neutral-100 px-6 py-6 bg-neutral-50">
          <JobDetail job={job} inline />

          {/* Apply / KYC gate */}
          <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between gap-3">
            <Link
              href={`/jobs/${job.slug}`}
              className="text-sm font-medium text-secondary hover:underline"
              onClick={e => e.stopPropagation()}
            >
              View full page →
            </Link>
            {isFreelancer && (
              isKycVerified ? (
                <button
                  className="px-4 py-2 bg-green-500 text-white rounded-lg font-semibold text-sm hover:bg-green-600 transition-colors"
                >
                  Apply
                </button>
              ) : (
                <button
                  disabled
                  title="Complete KYC to apply"
                  className="px-4 py-2 bg-neutral-200 text-neutral-400 rounded-lg font-semibold text-sm cursor-not-allowed"
                >
                  Apply (KYC required)
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}
