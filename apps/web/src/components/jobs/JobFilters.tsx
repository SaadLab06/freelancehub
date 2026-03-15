'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export interface FilterState {
  type: string
  skills: string[]
  country: string
  budgetMin: string
  budgetMax: string
}

interface JobFiltersProps {
  initialFilters?: Partial<FilterState>
  onFilterChange: (filters: FilterState, searchParams: string) => void
}

const JOB_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'fixed_price', label: 'Fixed Price' },
  { value: 'hourly', label: 'Hourly' },
  { value: 'monthly_salary', label: 'Monthly Salary' },
]

const COUNTRIES = [
  { value: '', label: 'All Countries' },
  { value: 'Algeria', label: 'Algeria' },
  { value: 'Morocco', label: 'Morocco' },
  { value: 'Tunisia', label: 'Tunisia' },
]

export default function JobFilters({ initialFilters = {}, onFilterChange }: JobFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [filters, setFilters] = useState<FilterState>({
    type: initialFilters.type ?? searchParams.get('type') ?? 'all',
    skills: initialFilters.skills ?? (searchParams.get('skills') ? searchParams.get('skills')!.split(',').filter(Boolean) : []),
    country: initialFilters.country ?? searchParams.get('country') ?? '',
    budgetMin: initialFilters.budgetMin ?? searchParams.get('budget_min') ?? '',
    budgetMax: initialFilters.budgetMax ?? searchParams.get('budget_max') ?? '',
  })

  const [skillInput, setSkillInput] = useState('')
  const [availableSkills, setAvailableSkills] = useState<string[]>([])
  const [skillsOpen, setSkillsOpen] = useState(false)

  // Fetch skills for autocomplete
  useEffect(() => {
    if (skillInput.length < 2) {
      setAvailableSkills([])
      return
    }
    const controller = new AbortController()
    fetch(`/api/skills?q=${encodeURIComponent(skillInput)}`, { signal: controller.signal })
      .then(r => r.json())
      .then((data: { skills: { id: string; name: string }[] }) => {
        setAvailableSkills(data.skills.map(s => s.name))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [skillInput])

  function buildParams(f: FilterState): URLSearchParams {
    const params = new URLSearchParams()
    if (f.type && f.type !== 'all') params.set('type', f.type)
    if (f.skills.length > 0) params.set('skills', f.skills.join(','))
    if (f.country) params.set('country', f.country)
    if (f.budgetMin) params.set('budget_min', f.budgetMin)
    if (f.budgetMax) params.set('budget_max', f.budgetMax)
    return params
  }

  function applyFilters(next: FilterState) {
    setFilters(next)
    const params = buildParams(next)
    // Sync to URL
    router.push(`/jobs?${params.toString()}`, { scroll: false })
    onFilterChange(next, params.toString())
  }

  function handleTypeChange(type: string) {
    applyFilters({ ...filters, type })
  }

  function handleCountryChange(country: string) {
    applyFilters({ ...filters, country })
  }

  function handleBudgetChange(field: 'budgetMin' | 'budgetMax', value: string) {
    applyFilters({ ...filters, [field]: value })
  }

  function addSkill(skill: string) {
    if (!filters.skills.includes(skill)) {
      applyFilters({ ...filters, skills: [...filters.skills, skill] })
    }
    setSkillInput('')
    setAvailableSkills([])
    setSkillsOpen(false)
  }

  function removeSkill(skill: string) {
    applyFilters({ ...filters, skills: filters.skills.filter(s => s !== skill) })
  }

  function handleClearAll() {
    const cleared: FilterState = { type: 'all', skills: [], country: '', budgetMin: '', budgetMax: '' }
    setFilters(cleared)
    setSkillInput('')
    router.push('/jobs', { scroll: false })
    onFilterChange(cleared, '')
  }

  const hasActiveFilters =
    filters.type !== 'all' ||
    filters.skills.length > 0 ||
    filters.country !== '' ||
    filters.budgetMin !== '' ||
    filters.budgetMax !== ''

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-4">
      {/* Job Type */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide w-16 flex-shrink-0">Type</span>
        <div className="flex flex-wrap gap-1.5">
          {JOB_TYPES.map(jt => (
            <button
              key={jt.value}
              onClick={() => handleTypeChange(jt.value)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                filters.type === jt.value
                  ? 'bg-secondary text-white border-secondary'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-secondary/50'
              }`}
            >
              {jt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        {/* Budget Range */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">Budget</span>
          <input
            type="number"
            placeholder="Min"
            value={filters.budgetMin}
            onChange={e => handleBudgetChange('budgetMin', e.target.value)}
            className="w-20 px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary"
          />
          <span className="text-neutral-400 text-xs">—</span>
          <input
            type="number"
            placeholder="Max"
            value={filters.budgetMax}
            onChange={e => handleBudgetChange('budgetMax', e.target.value)}
            className="w-20 px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary"
          />
        </div>

        {/* Country */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">Country</span>
          <select
            value={filters.country}
            onChange={e => handleCountryChange(e.target.value)}
            className="px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary bg-white"
          >
            {COUNTRIES.map(c => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        {/* Skills autocomplete */}
        <div className="relative flex items-center gap-2 flex-1 min-w-48">
          <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide flex-shrink-0">Skills</span>
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Add skill..."
              value={skillInput}
              onChange={e => {
                setSkillInput(e.target.value)
                setSkillsOpen(true)
              }}
              onBlur={() => setTimeout(() => setSkillsOpen(false), 150)}
              className="w-full px-2 py-1.5 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-secondary/30 focus:border-secondary"
            />
            {skillsOpen && availableSkills.length > 0 && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-neutral-200 rounded-lg shadow-md z-10 max-h-40 overflow-y-auto">
                {availableSkills.map(skill => (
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
      </div>

      {/* Active skill chips */}
      {filters.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pl-20">
          {filters.skills.map(skill => (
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
            onClick={handleClearAll}
            className="text-xs text-neutral-500 hover:text-secondary underline-offset-2 hover:underline transition-colors"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  )
}
