'use client'

import Link from 'next/link'
import type { JobListing, ScreeningQuestion } from '@freelancehub/database'

interface JobDetailProps {
  job: JobListing & {
    company_name: string
    company_logo_url: string | null
    company_slug: string
    screening_questions?: ScreeningQuestion[]
    screening_questions_count?: number
  }
  /** When true, renders a compact version for inline expansion */
  inline?: boolean
}

function formatDate(dateString: Date | string | null): string {
  if (!dateString) return ''
  const date = dateString instanceof Date ? dateString : new Date(dateString)
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

function getJobTypeBadge(jobType: string): { label: string; className: string } {
  switch (jobType) {
    case 'fixed_price':
      return { label: 'Fixed Price', className: 'bg-blue-100 text-blue-700' }
    case 'hourly':
      return { label: 'Hourly', className: 'bg-purple-100 text-purple-700' }
    case 'monthly_salary':
      return { label: 'Monthly Salary', className: 'bg-green-100 text-green-700' }
    default:
      return { label: jobType, className: 'bg-neutral-100 text-neutral-600' }
  }
}

function BudgetSection({ job }: { job: JobListing }) {
  if (job.job_type === 'fixed_price') {
    return (
      <div className="bg-neutral-50 rounded-lg p-4 space-y-2">
        <h3 className="text-sm font-semibold text-heading">Project Details</h3>
        {job.budget_amount && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Budget:</span> ${parseFloat(job.budget_amount).toLocaleString()}
          </p>
        )}
        {job.deadline && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Deadline:</span> {formatDate(job.deadline)}
          </p>
        )}
        {Array.isArray(job.milestones) && (job.milestones as { title: string; amount: number }[]).length > 0 && (
          <div>
            <p className="text-sm font-medium text-neutral-700 mb-1">Milestones:</p>
            <ul className="space-y-1">
              {(job.milestones as { title: string; amount: number }[]).map((m, idx) => (
                <li key={idx} className="text-sm text-neutral-600 flex justify-between">
                  <span>{m.title}</span>
                  <span className="font-medium">${m.amount.toLocaleString()}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }

  if (job.job_type === 'hourly') {
    return (
      <div className="bg-neutral-50 rounded-lg p-4 space-y-2">
        <h3 className="text-sm font-semibold text-heading">Rate Details</h3>
        {(job.hourly_rate_min || job.hourly_rate_max) && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Rate:</span>{' '}
            {job.hourly_rate_min && job.hourly_rate_max
              ? `$${job.hourly_rate_min}–$${job.hourly_rate_max}/hr`
              : job.hourly_rate_min
              ? `From $${job.hourly_rate_min}/hr`
              : `Up to $${job.hourly_rate_max}/hr`}
          </p>
        )}
        {job.hours_per_week && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Hours/week:</span> {job.hours_per_week}
          </p>
        )}
        {job.estimated_duration && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Duration:</span> {job.estimated_duration}
          </p>
        )}
      </div>
    )
  }

  if (job.job_type === 'monthly_salary') {
    return (
      <div className="bg-neutral-50 rounded-lg p-4 space-y-2">
        <h3 className="text-sm font-semibold text-heading">Salary Details</h3>
        {job.monthly_rate && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Monthly Rate:</span> ${parseFloat(job.monthly_rate).toLocaleString()}/mo
          </p>
        )}
        {job.contract_duration && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Contract Duration:</span> {job.contract_duration}
          </p>
        )}
        {job.trial_period_days && (
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Trial Period:</span> {job.trial_period_days} days
          </p>
        )}
      </div>
    )
  }

  return null
}

export default function JobDetail({ job, inline = false }: JobDetailProps) {
  const badge = getJobTypeBadge(job.job_type)
  const sqCount = job.screening_questions?.length ?? job.screening_questions_count ?? 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        {job.company_logo_url ? (
          <img
            src={job.company_logo_url}
            alt={`${job.company_name} logo`}
            className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border border-neutral-200"
          />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0 border border-neutral-200">
            <span className="text-lg font-bold text-neutral-400">
              {job.company_name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-heading leading-tight">{job.title}</h2>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Link
              href={`/companies/${job.company_slug}`}
              className="text-sm text-neutral-500 hover:text-secondary"
              onClick={e => e.stopPropagation()}
            >
              {job.company_name}
            </Link>
            <span className="text-neutral-300">·</span>
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${badge.className}`}>
              {badge.label}
            </span>
          </div>
        </div>
      </div>

      {/* Type-specific budget/rate section */}
      <BudgetSection job={job} />

      {/* Description */}
      <div>
        <h3 className="text-sm font-semibold text-heading mb-2">Job Description</h3>
        <div className="text-sm text-neutral-700 space-y-2 leading-relaxed">
          {job.description.split('\n').filter(Boolean).map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </div>

      {/* Skills */}
      {job.skills && job.skills.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-heading mb-2">Required Skills</h3>
          <div className="flex flex-wrap gap-2">
            {job.skills.map(skill => (
              <span key={skill} className="text-xs bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-full">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Screening questions count */}
      {sqCount > 0 && (
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <svg className="w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>
            {sqCount} screening question{sqCount > 1 ? 's' : ''} required when applying
          </span>
        </div>
      )}

      {/* Posted date */}
      {job.published_at && (
        <p className="text-xs text-neutral-400">
          Posted {formatDate(job.published_at)}
          {job.deadline && ` · Deadline ${formatDate(job.deadline)}`}
        </p>
      )}

      {/* View full page link (inline expand only) */}
      {inline && (
        <div className="pt-2 border-t border-neutral-100">
          <Link
            href={`/jobs/${job.slug}`}
            className="text-sm font-medium text-secondary hover:underline"
            onClick={e => e.stopPropagation()}
          >
            View full page →
          </Link>
        </div>
      )}
    </div>
  )
}
