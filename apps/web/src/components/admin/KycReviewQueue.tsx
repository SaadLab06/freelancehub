'use client'

import { useState, useEffect, useCallback } from 'react'
import type { KycStatus } from '@freelancehub/database'
import type { KycSubmissionWithFreelancer } from '@/app/api/admin/kyc/route'
import KycReviewModal from './KycReviewModal'

const STATUS_OPTIONS: { value: KycStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'more_info_requested', label: 'More Info Requested' },
]

const STATUS_BADGE: Record<KycStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-neutral-100 text-neutral-600' },
  pending_review: { label: 'Pending Review', className: 'bg-yellow-100 text-yellow-700' },
  approved: { label: 'Approved', className: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-700' },
  more_info_requested: { label: 'More Info Needed', className: 'bg-orange-100 text-orange-700' },
}

function daysWaiting(submittedAt: Date | string | null): string {
  if (!submittedAt) return ''
  const date = submittedAt instanceof Date ? submittedAt : new Date(submittedAt)
  const days = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))
  if (days === 0) return 'Today'
  if (days === 1) return '1 day waiting'
  return `${days} days waiting`
}

function formatDate(dateStr: Date | string | null): string {
  if (!dateStr) return '—'
  const date = dateStr instanceof Date ? dateStr : new Date(dateStr)
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function Avatar({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="w-12 h-12 rounded-full object-cover border border-neutral-200"
      />
    )
  }
  const initials = name
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()
  return (
    <div className="w-12 h-12 rounded-full bg-secondary/10 text-secondary flex items-center justify-center text-sm font-semibold border border-neutral-200">
      {initials || '?'}
    </div>
  )
}

export default function KycReviewQueue() {
  const [statusFilter, setStatusFilter] = useState<KycStatus | 'all'>('pending_review')
  const [sort, setSort] = useState<'oldest' | 'newest'>('oldest')
  const [page, setPage] = useState(1)
  const [submissions, setSubmissions] = useState<KycSubmissionWithFreelancer[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedSubmission, setSelectedSubmission] = useState<KycSubmissionWithFreelancer | null>(null)
  const [pendingCount, setPendingCount] = useState<number | null>(null)

  const LIMIT = 20

  const fetchSubmissions = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        sort,
        page: String(page),
        limit: String(LIMIT),
      })
      if (statusFilter !== 'all') {
        params.set('status', statusFilter)
      }
      const res = await fetch(`/api/admin/kyc?${params.toString()}`)
      if (!res.ok) {
        const body = await res.json() as { error: string }
        throw new Error(body.error || 'Failed to load submissions')
      }
      const data = await res.json() as {
        submissions: KycSubmissionWithFreelancer[]
        total: number
        page: number
      }
      setSubmissions(data.submissions)
      setTotal(data.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, sort, page])

  // Fetch pending count for stats
  const fetchPendingCount = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/kyc?status=pending_review&limit=1')
      if (res.ok) {
        const data = await res.json() as { total: number }
        setPendingCount(data.total)
      }
    } catch {
      // non-critical
    }
  }, [])

  useEffect(() => {
    void fetchSubmissions()
  }, [fetchSubmissions])

  useEffect(() => {
    void fetchPendingCount()
  }, [fetchPendingCount])

  const handleFilterChange = (newStatus: KycStatus | 'all') => {
    setStatusFilter(newStatus)
    setPage(1)
  }

  const handleSortChange = () => {
    setSort(s => s === 'oldest' ? 'newest' : 'oldest')
    setPage(1)
  }

  const handleReviewComplete = () => {
    setSelectedSubmission(null)
    void fetchSubmissions()
    void fetchPendingCount()
  }

  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div>
      {/* Stats bar */}
      <div className="flex items-center gap-6 mb-6">
        <div className="bg-white rounded-lg border border-neutral-200 px-4 py-3">
          <p className="text-xs text-neutral-500 uppercase tracking-wide">Pending Review</p>
          <p className="text-2xl font-bold text-yellow-600 mt-0.5">
            {pendingCount === null ? '—' : pendingCount}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 px-4 py-3">
          <p className="text-xs text-neutral-500 uppercase tracking-wide">
            {statusFilter === 'all' ? 'Total (All Statuses)' : `Total (${STATUS_OPTIONS.find(s => s.value === statusFilter)?.label})`}
          </p>
          <p className="text-2xl font-bold text-neutral-900 mt-0.5">{loading ? '—' : total}</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-3 mb-6 bg-white border border-neutral-200 rounded-lg px-4 py-3">
        <span className="text-sm font-medium text-neutral-500 mr-2">Filter:</span>
        <div className="flex gap-2 flex-wrap">
          {STATUS_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => handleFilterChange(opt.value)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                statusFilter === opt.value
                  ? 'bg-secondary text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <button
            onClick={handleSortChange}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-neutral-100 text-neutral-600 hover:bg-neutral-200 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
            </svg>
            {sort === 'oldest' ? 'Oldest First' : 'Newest First'}
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && submissions.length === 0 && (
        <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
          <svg className="w-12 h-12 text-neutral-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-neutral-600 font-medium">No submissions found</p>
          <p className="text-neutral-400 text-sm mt-1">
            {statusFilter === 'pending_review' ? 'No pending reviews — queue is clear.' : 'No submissions match this filter.'}
          </p>
        </div>
      )}

      {/* Card grid */}
      {!loading && submissions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {submissions.map(submission => {
            const badge = STATUS_BADGE[submission.status]
            const isPending = submission.status === 'pending_review'
            return (
              <div
                key={submission.id}
                className="bg-white rounded-lg border border-neutral-200 shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col gap-3"
              >
                {/* Header: avatar + name + email */}
                <div className="flex items-start gap-3">
                  <Avatar
                    name={submission.freelancer.full_name}
                    avatarUrl={submission.freelancer.avatar_url}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-neutral-900 text-sm truncate">
                      {submission.freelancer.full_name || '—'}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {submission.freelancer.email || '—'}
                    </p>
                    <p className="text-xs text-neutral-400 truncate">
                      @{submission.freelancer.username || '—'}
                    </p>
                  </div>
                </div>

                {/* Status badge */}
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
                    {badge.label}
                  </span>
                  {isPending && submission.submitted_at && (
                    <span className="text-xs text-yellow-600 font-medium">
                      {daysWaiting(submission.submitted_at)}
                    </span>
                  )}
                </div>

                {/* Submission date */}
                <div className="text-xs text-neutral-400">
                  Submitted: {formatDate(submission.submitted_at)}
                </div>

                {/* Review button */}
                <button
                  onClick={() => setSelectedSubmission(submission)}
                  className="mt-auto w-full py-2 px-4 rounded-md bg-secondary text-white text-sm font-medium hover:bg-secondary/90 transition-colors"
                >
                  Review
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <span className="text-sm text-neutral-600">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}

      {/* Review modal */}
      {selectedSubmission && (
        <KycReviewModal
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onComplete={handleReviewComplete}
        />
      )}
    </div>
  )
}
