'use client'

import { useState, useRef, useCallback } from 'react'

interface JobSearchBarProps {
  initialQuery?: string
  onResults: (hits: SearchHit[], query: string, loading: boolean) => void
}

export interface SearchHit {
  id: string
  title: string
  description: string
  job_type: string
  skills: string[]
  country: string
  slug: string
  budget_amount: number | null
  hourly_rate_min: number | null
  hourly_rate_max: number | null
  monthly_rate: number | null
  published_at: string | null
  company_name: string
  company_logo_url: string | null
}

export default function JobSearchBar({ initialQuery = '', onResults }: JobSearchBarProps) {
  const [query, setQuery] = useState(initialQuery)
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  const search = useCallback(
    async (q: string, extraParams?: string) => {
      onResults([], q, true)
      try {
        const params = new URLSearchParams()
        if (q) params.set('q', q)
        if (extraParams) {
          for (const [key, value] of new URLSearchParams(extraParams).entries()) {
            params.set(key, value)
          }
        }
        const res = await fetch(`/api/jobs/search?${params.toString()}`)
        if (!res.ok) throw new Error('Search failed')
        const data = await res.json() as { hits: SearchHit[] }
        onResults(data.hits, q, false)
      } catch {
        onResults([], q, false)
      }
    },
    [onResults]
  )

  function handleChange(value: string) {
    setQuery(value)

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      search(value)
    }, 300)
  }

  function handleClear() {
    setQuery('')
    if (debounceRef.current) clearTimeout(debounceRef.current)
    onResults([], '', false)
  }

  return (
    <div className="relative w-full">
      {/* Search icon */}
      <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
        <svg className="w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
        </svg>
      </div>

      <input
        type="text"
        value={query}
        onChange={e => handleChange(e.target.value)}
        placeholder="Search jobs..."
        className="w-full pl-9 pr-9 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary placeholder:text-neutral-400"
      />

      {/* Clear button */}
      {query && (
        <button
          onClick={handleClear}
          className="absolute inset-y-0 right-3 flex items-center text-neutral-400 hover:text-neutral-600"
          aria-label="Clear search"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
