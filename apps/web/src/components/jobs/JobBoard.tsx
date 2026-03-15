'use client'

import { useState, useEffect, useCallback } from 'react'
import type { JobListing, JobType } from '@freelancehub/database'
import JobListRow from './JobListRow'
import JobSearchBar, { type SearchHit } from './JobSearchBar'
import JobFilters, { type FilterState } from './JobFilters'

interface JobBoardJob extends JobListing {
  company_name: string
  company_logo_url: string | null
  company_slug: string
  screening_questions_count: number
}

interface JobBoardProps {
  isFreelancer: boolean
  isKycVerified: boolean
  initialQuery?: string
  initialFilters?: Partial<FilterState>
}

interface PaginationMeta {
  total: number
  page: number
  limit: number
  hasMore: boolean
}

type DisplayJob = JobBoardJob | SearchHit

function isJobBoardJob(job: DisplayJob): job is JobBoardJob {
  return 'company_slug' in job
}

export default function JobBoard({ isFreelancer, isKycVerified, initialQuery = '', initialFilters }: JobBoardProps) {
  const [jobs, setJobs] = useState<JobBoardJob[]>([])
  const [pagination, setPagination] = useState<PaginationMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  // Search state
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [searchResults, setSearchResults] = useState<SearchHit[] | null>(null)
  const [searchLoading, setSearchLoading] = useState(false)
  const [activeFilters, setActiveFilters] = useState<FilterState | null>(null)

  const isSearchActive = searchQuery.trim() !== '' || (activeFilters !== null && (
    activeFilters.type !== 'all' ||
    activeFilters.skills.length > 0 ||
    activeFilters.country !== '' ||
    activeFilters.budgetMin !== '' ||
    activeFilters.budgetMax !== ''
  ))

  const fetchJobs = useCallback(async (pageNum: number, append = false) => {
    if (append) {
      setLoadingMore(true)
    } else {
      setLoading(true)
      setError(null)
    }

    try {
      const res = await fetch(`/api/jobs?page=${pageNum}&limit=20`)
      if (!res.ok) throw new Error('Failed to load jobs')
      const data = await res.json() as { jobs: JobBoardJob[]; pagination: PaginationMeta }

      if (append) {
        setJobs(prev => [...prev, ...data.jobs])
      } else {
        setJobs(data.jobs)
      }
      setPagination(data.pagination)
    } catch {
      setError('Failed to load jobs. Please try again.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    fetchJobs(1)
  }, [fetchJobs])

  function handleLoadMore() {
    const nextPage = page + 1
    setPage(nextPage)
    fetchJobs(nextPage, true)
  }

  function handleSearchResults(hits: SearchHit[], query: string, isLoading: boolean) {
    setSearchQuery(query)
    setSearchLoading(isLoading)
    if (!isLoading) {
      setSearchResults(query.trim() !== '' || isSearchActive ? hits : null)
    }
  }

  function handleFilterChange(filters: FilterState, searchParamStr: string) {
    setActiveFilters(filters)
    setSearchLoading(true)

    // Build search URL with current query + filter params
    const params = new URLSearchParams(searchParamStr)
    if (searchQuery.trim()) params.set('q', searchQuery)

    fetch(`/api/jobs/search?${params.toString()}`)
      .then(r => r.json())
      .then((data: { hits: SearchHit[] }) => {
        setSearchResults(data.hits)
        setSearchLoading(false)
      })
      .catch(() => {
        setSearchLoading(false)
      })
  }

  // Determine what to display
  const displayJobs: DisplayJob[] = isSearchActive && searchResults !== null
    ? searchResults
    : jobs

  const showingSearchResults = isSearchActive && searchResults !== null

  // Loading skeleton
  const loadingSkeleton = (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="bg-white rounded-xl shadow-card px-6 py-4 animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-neutral-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-neutral-200 rounded w-1/3" />
              <div className="h-3 bg-neutral-100 rounded w-1/5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <JobSearchBar
        initialQuery={initialQuery}
        onResults={handleSearchResults}
      />

      {/* Filters */}
      <JobFilters
        initialFilters={initialFilters}
        onFilterChange={handleFilterChange}
      />

      {/* Results section */}
      {(loading && !isSearchActive) || searchLoading ? (
        loadingSkeleton
      ) : error && !isSearchActive ? (
        <div className="bg-white rounded-xl shadow-card px-6 py-10 text-center">
          <p className="text-neutral-600 mb-4">{error}</p>
          <button
            onClick={() => fetchJobs(1)}
            className="px-4 py-2 bg-secondary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Result count */}
          <p className="text-sm text-neutral-500">
            {showingSearchResults
              ? `${displayJobs.length} result${displayJobs.length !== 1 ? 's' : ''} found`
              : pagination
                ? `${pagination.total} job${pagination.total !== 1 ? 's' : ''} available`
                : 'Showing all jobs'
            }
          </p>

          {displayJobs.length === 0 ? (
            <div className="bg-white rounded-xl shadow-card px-6 py-16 text-center">
              {showingSearchResults ? (
                <>
                  <p className="text-neutral-500 text-lg font-medium">No results found</p>
                  <p className="text-neutral-400 text-sm mt-1">Try a different search term or adjust your filters.</p>
                </>
              ) : (
                <>
                  <p className="text-neutral-500 text-lg font-medium">No jobs posted yet</p>
                  <p className="text-neutral-400 text-sm mt-1">Check back soon for new opportunities.</p>
                </>
              )}
            </div>
          ) : (
            <>
              {displayJobs.map(job => {
                // Normalize search hit to JobBoardJob shape for JobListRow
                const normalized: JobBoardJob = isJobBoardJob(job)
                  ? job
                  : {
                      ...job,
                      job_type: job.job_type as JobType,
                      status: 'published' as const,
                      company_slug: '',
                      company_id: '',
                      deadline: null,
                      milestones: [] as unknown,
                      // SearchHit has numeric rates; JobListing uses string (Drizzle numeric -> string)
                      budget_amount: job.budget_amount != null ? String(job.budget_amount) : null,
                      hourly_rate_min: job.hourly_rate_min != null ? String(job.hourly_rate_min) : null,
                      hourly_rate_max: job.hourly_rate_max != null ? String(job.hourly_rate_max) : null,
                      monthly_rate: job.monthly_rate != null ? String(job.monthly_rate) : null,
                      hours_per_week: null,
                      estimated_duration: null,
                      contract_duration: null,
                      trial_period_days: null,
                      screening_questions_count: 0,
                      // SearchHit has string published_at; JobListing uses Date
                      published_at: job.published_at ? new Date(job.published_at) : null,
                      created_at: job.published_at ? new Date(job.published_at) : new Date(),
                      updated_at: job.published_at ? new Date(job.published_at) : new Date(),
                    }
                return (
                  <JobListRow
                    key={job.id}
                    job={normalized}
                    isFreelancer={isFreelancer}
                    isKycVerified={isKycVerified}
                  />
                )
              })}

              {/* Load more — only when not in search mode */}
              {!showingSearchResults && pagination?.hasMore && (
                <div className="flex justify-center pt-4">
                  <button
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="px-6 py-2.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-card"
                  >
                    {loadingMore ? 'Loading...' : 'Load more jobs'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
