'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import type { JobListing, JobType, JobStatus } from '@freelancehub/database'

type Tab = 'active' | 'draft' | 'closed'

interface JobWithCount extends JobListing {
  screening_questions_count: number
}

function jobTypeBadge(type: JobType) {
  const map: Record<JobType, { label: string; cls: string }> = {
    fixed_price: { label: 'Fixed Price', cls: 'bg-blue-100 text-blue-700' },
    hourly: { label: 'Hourly', cls: 'bg-purple-100 text-purple-700' },
    monthly_salary: { label: 'Monthly', cls: 'bg-green-100 text-green-700' },
  }
  const { label, cls } = map[type]
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${cls}`}>{label}</span>
}

function formatDate(dateStr: Date | string | null) {
  if (!dateStr) return '—'
  const date = dateStr instanceof Date ? dateStr : new Date(dateStr)
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function EmptyState({ tab }: { tab: Tab }) {
  const messages: Record<Tab, { heading: string; sub: string }> = {
    active: { heading: 'No active job postings', sub: 'Publish a job to start receiving applications.' },
    draft: { heading: 'No drafts saved', sub: 'Save a job as draft to continue editing later.' },
    closed: { heading: 'No closed postings', sub: 'Closed jobs will appear here.' },
  }
  const { heading, sub } = messages[tab]
  return (
    <div className="text-center py-16">
      <p className="text-lg font-semibold text-heading">{heading}</p>
      <p className="text-sm text-neutral-500 mt-1">{sub}</p>
      {tab !== 'closed' && (
        <Link href="/company/jobs/new" className="mt-4 inline-block">
          <Button variant="primary" size="sm">Post a Job</Button>
        </Link>
      )}
    </div>
  )
}

export function CompanyJobDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('active')
  const [jobs, setJobs] = useState<JobWithCount[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState('')

  const fetchJobs = useCallback(async (tab: Tab) => {
    setLoading(true)
    setError('')
    try {
      const statusParam = tab === 'active' ? 'active' : tab === 'draft' ? 'draft' : 'closed'
      const res = await fetch(`/api/company/jobs?status=${statusParam}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to load jobs')
        return
      }
      setJobs(data.jobs || [])
    } catch {
      setError('Failed to load jobs')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchJobs(activeTab)
  }, [activeTab, fetchJobs])

  async function handleClose(jobId: string) {
    if (!confirm('Are you sure you want to close this job posting? This cannot be undone.')) return
    setActionLoading(jobId)
    try {
      const res = await fetch(`/api/company/jobs/${jobId}`, { method: 'DELETE' })
      if (!res.ok) {
        const d = await res.json()
        alert(d.error || 'Failed to close job')
        return
      }
      await fetchJobs(activeTab)
    } finally {
      setActionLoading(null)
    }
  }

  async function handlePublish(jobId: string) {
    setActionLoading(jobId)
    try {
      const res = await fetch(`/api/company/jobs/${jobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'published' }),
      })
      if (!res.ok) {
        const d = await res.json()
        alert(d.error || 'Failed to publish job')
        return
      }
      await fetchJobs(activeTab)
    } finally {
      setActionLoading(null)
    }
  }

  async function handleDuplicate(job: JobWithCount) {
    setActionLoading(`dup-${job.id}`)
    try {
      // Fetch full job (with screening questions)
      const fetchRes = await fetch(`/api/company/jobs/${job.id}`)
      const fetchData = await fetchRes.json()
      const fullJob = fetchData.job

      const res = await fetch('/api/company/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${fullJob.title} (Copy)`,
          description: fullJob.description,
          job_type: fullJob.job_type,
          status: 'draft',
          skills: fullJob.skills,
          country: fullJob.country,
          screening_questions: fullJob.screening_questions?.map((sq: { question_text: string; question_type: string; options: string[] | null }) => ({
            question_text: sq.question_text,
            question_type: sq.question_type,
            options: sq.options,
          })) ?? [],
          budget_amount: fullJob.budget_amount,
          deadline: fullJob.deadline,
          milestones: fullJob.milestones,
          hourly_rate_min: fullJob.hourly_rate_min,
          hourly_rate_max: fullJob.hourly_rate_max,
          hours_per_week: fullJob.hours_per_week,
          estimated_duration: fullJob.estimated_duration,
          monthly_rate: fullJob.monthly_rate,
          contract_duration: fullJob.contract_duration,
          trial_period_days: fullJob.trial_period_days,
        }),
      })
      if (!res.ok) {
        const d = await res.json()
        alert(d.error || 'Failed to duplicate job')
        return
      }
      // Switch to drafts tab to show the new copy
      setActiveTab('draft')
    } finally {
      setActionLoading(null)
    }
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'active', label: 'Active' },
    { key: 'draft', label: 'Drafts' },
    { key: 'closed', label: 'Closed' },
  ]

  return (
    <div className="bg-white rounded-xl shadow-card overflow-hidden">
      {/* Tab Header */}
      <div className="border-b border-neutral-200 px-6">
        <nav className="flex gap-6" aria-label="Job status tabs">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`py-4 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-neutral-500 hover:text-heading'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : error ? (
          <div className="text-center py-10">
            <p className="text-red-600 text-sm">{error}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => fetchJobs(activeTab)}>
              Retry
            </Button>
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState tab={activeTab} />
        ) : (
          <div className="space-y-3">
            {jobs.map(job => (
              <div
                key={job.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-neutral-200 hover:border-primary/30 hover:bg-neutral-50 transition-colors"
              >
                {/* Left: Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-heading text-sm truncate">{job.title}</h3>
                    {jobTypeBadge(job.job_type)}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-neutral-500">
                    <span>Posted {formatDate(job.created_at)}</span>
                    {job.screening_questions_count > 0 && (
                      <span>{job.screening_questions_count} screening question{job.screening_questions_count > 1 ? 's' : ''}</span>
                    )}
                    {job.job_type === 'fixed_price' && job.budget_amount && (
                      <span>${parseFloat(job.budget_amount).toLocaleString()} budget</span>
                    )}
                    {job.job_type === 'hourly' && job.hourly_rate_min && (
                      <span>${job.hourly_rate_min}–${job.hourly_rate_max}/hr</span>
                    )}
                    {job.job_type === 'monthly_salary' && job.monthly_rate && (
                      <span>${parseFloat(job.monthly_rate).toLocaleString()}/month</span>
                    )}
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Link href={`/company/jobs/${job.id}/edit`}>
                    <Button variant="outline" size="sm">Edit</Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={actionLoading === `dup-${job.id}`}
                    onClick={() => handleDuplicate(job)}
                  >
                    Duplicate
                  </Button>
                  {activeTab === 'draft' && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={actionLoading === job.id}
                      onClick={() => handlePublish(job.id)}
                    >
                      Publish
                    </Button>
                  )}
                  {activeTab === 'active' && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={actionLoading === job.id}
                      onClick={() => handleClose(job.id)}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      Close
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
