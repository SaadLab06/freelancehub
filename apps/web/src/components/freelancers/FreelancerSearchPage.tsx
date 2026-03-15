'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import FreelancerCard, { type FreelancerResult } from './FreelancerCard'

interface FreelancerSearchPageProps {
  initialQuery?: string
  initialSkills?: string[]
  initialAvailability?: string
  initialRateMin?: string
  initialRateMax?: string
  initialSort?: string
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'rate_asc', label: 'Rate: Low to High' },
  { value: 'rate_desc', label: 'Rate: High to Low' },
]

const AVAILABILITY_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'not_available', label: 'Not Available' },
]

export default function FreelancerSearchPage({
  initialQuery = '',
  initialSkills = [],
  initialAvailability = 'all',
  initialRateMin = '',
  initialRateMax = '',
  initialSort = 'newest',
}: FreelancerSearchPageProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Filter state — initialized from URL params (supports shareable links)
  const [query, setQuery] = useState(initialQuery || searchParams.get('q') || '')
  const [skills, setSkills] = useState<string[]>(
    initialSkills.length > 0
      ? initialSkills
      : (searchParams.get('skills') ? searchParams.get('skills')!.split(',').filter(Boolean) : [])
  )
  const [availability, setAvailability] = useState(
    initialAvailability !== 'all' ? initialAvailability : (searchParams.get('availability') ?? 'all')
  )
  const [rateMin, setRateMin] = useState(initialRateMin || searchParams.get('rate_min') || '')
  const [rateMax, setRateMax] = useState(initialRateMax || searchParams.get('rate_max') || '')
  const [sort, setSort] = useState(initialSort !== 'newest' ? initialSort : (searchParams.get('sort') ?? 'newest'))

  // Skills autocomplete
  const [skillInput, setSkillInput] = useState('')
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([])
  const [skillsOpen, setSkillsOpen] = useState(false)

  // Results state
  const [freelancers, setFreelancers] = useState<FreelancerResult[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Debounce timer
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Build URL search params string from current filter state
  function buildParams(overrides?: Partial<{
    q: string; skills: string[]; availability: string;
    rateMin: string; rateMax: string; sort: string; page: number
  }>): URLSearchParams {
    const p = new URLSearchParams()
    const q2 = overrides?.q ?? query
    const sk = overrides?.skills ?? skills
    const av = overrides?.availability ?? availability
    const rMin = overrides?.rateMin ?? rateMin
    const rMax = overrides?.rateMax ?? rateMax
    const s = overrides?.sort ?? sort
    const pg = overrides?.page ?? 1

    if (q2) p.set('q', q2)
    if (sk.length > 0) p.set('skills', sk.join(','))
    if (av !== 'all') p.set('availability', av)
    if (rMin) p.set('rate_min', rMin)
    if (rMax) p.set('rate_max', rMax)
    if (s !== 'newest') p.set('sort', s)
    if (pg > 1) p.set('page', String(pg))
    return p
  }

  // Sync filter state to URL (shareable, bookmarkable)
  function syncUrl(overrides?: Parameters<typeof buildParams>[0]) {
    const params = buildParams(overrides)
    router.push(`/freelancers?${params.toString()}`, { scroll: false })
  }

  // Fetch freelancers from API
  const fetchFreelancers = useCallback(async (
    overrides?: Parameters<typeof buildParams>[0],
    append = false
  ) => {
    if (append) setLoadingMore(true)
    else { setLoading(true); setError(null) }

    try {
      const params = buildParams(overrides)
      params.set('limit', '20')
      const res = await fetch(`/api/freelancers/search?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load freelancers')
      const data = await res.json() as {
        freelancers: FreelancerResult[]
        total: number
        hasMore: boolean
      }

      if (append) {
        setFreelancers(prev => [...prev, ...data.freelancers])
      } else {
        setFreelancers(data.freelancers)
      }
      setTotal(data.total)
      setHasMore(data.hasMore)
    } catch {
      setError('Failed to load freelancers. Please try again.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, skills, availability, rateMin, rateMax, sort])

  // Initial load
  useEffect(() => {
    void fetchFreelancers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch skills suggestions for autocomplete
  useEffect(() => {
    if (skillInput.length < 2) { setSkillSuggestions([]); return }
    const controller = new AbortController()
    fetch(`/api/skills?q=${encodeURIComponent(skillInput)}`, { signal: controller.signal })
      .then(r => r.json())
      .then((data: { skills: { id: string; name: string }[] }) => {
        setSkillSuggestions(data.skills.map(s => s.name).filter(n => !skills.includes(n)))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [skillInput, skills])

  // Debounced search trigger on query change
  function handleQueryChange(value: string) {
    setQuery(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setPage(1)
      syncUrl({ q: value })
      void fetchFreelancers({ q: value, page: 1 })
    }, 300)
  }

  function applyFilter(newFilters: Partial<{
    skills: string[]; availability: string; rateMin: string; rateMax: string; sort: string
  }>) {
    const next = {
      skills: newFilters.skills ?? skills,
      availability: newFilters.availability ?? availability,
      rateMin: newFilters.rateMin ?? rateMin,
      rateMax: newFilters.rateMax ?? rateMax,
      sort: newFilters.sort ?? sort,
    }
    if (newFilters.skills !== undefined) setSkills(next.skills)
    if (newFilters.availability !== undefined) setAvailability(next.availability)
    if (newFilters.rateMin !== undefined) setRateMin(next.rateMin)
    if (newFilters.rateMax !== undefined) setRateMax(next.rateMax)
    if (newFilters.sort !== undefined) setSort(next.sort)
    setPage(1)
    syncUrl({ ...next, page: 1 })
    void fetchFreelancers({ ...next, page: 1 })
  }

  function addSkill(skill: string) {
    if (!skills.includes(skill)) {
      applyFilter({ skills: [...skills, skill] })
    }
    setSkillInput('')
    setSkillSuggestions([])
    setSkillsOpen(false)
  }

  function removeSkill(skill: string) {
    applyFilter({ skills: skills.filter(s => s !== skill) })
  }

  function handleLoadMore() {
    const nextPage = page + 1
    setPage(nextPage)
    void fetchFreelancers({ page: nextPage }, true)
  }

  function clearAllFilters() {
    setQuery('')
    setSkills([])
    setAvailability('all')
    setRateMin('')
    setRateMax('')
    setSort('newest')
    setPage(1)
    router.push('/freelancers', { scroll: false })
    void fetchFreelancers({ q: '', skills: [], availability: 'all', rateMin: '', rateMax: '', sort: 'newest', page: 1 })
  }

  const hasActiveFilters =
    query !== '' ||
    skills.length > 0 ||
    availability !== 'all' ||
    rateMin !== '' ||
    rateMax !== '' ||
    sort !== 'newest'

  // Loading skeleton
  const skeleton = (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="bg-white rounded-xl shadow-card px-6 py-5 animate-pulse">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-neutral-200 flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-neutral-200 rounded w-1/3" />
              <div className="h-3 bg-neutral-100 rounded w-1/4" />
              <div className="h-3 bg-neutral-100 rounded w-2/3" />
              <div className="flex gap-1.5 mt-2">
                <div className="h-5 w-16 bg-neutral-100 rounded-full" />
                <div className="h-5 w-16 bg-neutral-100 rounded-full" />
                <div className="h-5 w-16 bg-neutral-100 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="relative">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <svg className="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="Search by name, bio, or skills..."
          value={query}
          onChange={e => handleQueryChange(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary shadow-card"
        />
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-4">
        {/* Row 1: Availability + Sort */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Availability toggle */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide flex-shrink-0">Status</span>
            <div className="flex gap-1">
              {AVAILABILITY_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => applyFilter({ availability: opt.value })}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    availability === opt.value
                      ? 'bg-secondary text-white border-secondary'
                      : 'bg-white text-neutral-600 border-neutral-200 hover:border-secondary/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rate range */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide flex-shrink-0">Rate</span>
            <input
              type="number"
              placeholder="Min €"
              value={rateMin}
              onChange={e => applyFilter({ rateMin: e.target.value })}
              className="w-20 px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary"
            />
            <span className="text-neutral-400 text-xs">—</span>
            <input
              type="number"
              placeholder="Max €"
              value={rateMax}
              onChange={e => applyFilter({ rateMax: e.target.value })}
              className="w-20 px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary"
            />
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide flex-shrink-0">Sort</span>
            <select
              value={sort}
              onChange={e => applyFilter({ sort: e.target.value })}
              className="px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary bg-white"
            >
              {SORT_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Skills autocomplete */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide flex-shrink-0">Skills</span>
          <div className="relative flex-1 min-w-48">
            <input
              type="text"
              placeholder="Filter by skill..."
              value={skillInput}
              onChange={e => { setSkillInput(e.target.value); setSkillsOpen(true) }}
              onBlur={() => setTimeout(() => setSkillsOpen(false), 150)}
              className="w-full px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary"
            />
            {skillsOpen && skillSuggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-neutral-200 rounded-lg shadow-md z-10 max-h-40 overflow-y-auto">
                {skillSuggestions.map(skill => (
                  <button
                    key={skill}
                    onMouseDown={() => addSkill(skill)}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-neutral-50 transition-colors"
                  >
                    {skill}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Active skill chips */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pl-14">
            {skills.map(skill => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-secondary/10 text-secondary rounded-full text-xs font-medium"
              >
                {skill}
                <button
                  onClick={() => removeSkill(skill)}
                  className="ml-0.5 hover:text-secondary/70"
                  aria-label={`Remove ${skill}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Clear all */}
        {hasActiveFilters && (
          <div className="flex justify-end pt-1">
            <button
              onClick={clearAllFilters}
              className="text-xs text-neutral-500 hover:text-secondary underline-offset-2 hover:underline transition-colors"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        skeleton
      ) : error ? (
        <div className="bg-white rounded-xl shadow-card px-6 py-10 text-center">
          <p className="text-neutral-600 mb-4">{error}</p>
          <button
            onClick={() => { void fetchFreelancers() }}
            className="px-4 py-2 bg-secondary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Result count */}
          <p className="text-sm text-neutral-500">
            {total === 0
              ? 'No verified freelancers found'
              : `${total} verified freelancer${total !== 1 ? 's' : ''} found`
            }
          </p>

          {freelancers.length === 0 ? (
            <div className="bg-white rounded-xl shadow-card px-6 py-16 text-center">
              <p className="text-neutral-500 text-lg font-medium">No freelancers match your filters</p>
              <p className="text-neutral-400 text-sm mt-1">Try broadening your search or adjusting your filters.</p>
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="mt-4 px-4 py-2 bg-secondary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {freelancers.map(freelancer => (
                  <FreelancerCard key={freelancer.id} freelancer={freelancer} />
                ))}
              </div>

              {/* Load more */}
              {hasMore && (
                <div className="flex justify-center pt-4">
                  <button
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="px-6 py-2.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-card"
                  >
                    {loadingMore ? 'Loading...' : 'Load more freelancers'}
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
