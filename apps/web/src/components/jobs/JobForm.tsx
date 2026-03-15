'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { JobListing, ScreeningQuestion, JobType, ScreeningQuestionType, Skill } from '@freelancehub/database'

// ── Types ──────────────────────────────────────────────────────────────────

interface Milestone {
  title: string
  amount: number
}

interface ScreeningQuestionForm {
  question_text: string
  question_type: ScreeningQuestionType
  options: string[]
}

interface JobFormProps {
  initialJob?: JobListing & { screening_questions: ScreeningQuestion[] }
  mode: 'create' | 'edit'
}

// ── Preview Component ─────────────────────────────────────────────────────

function JobPreview({
  form,
  jobType,
  milestones,
  screeningQuestions,
  onBack,
}: {
  form: ReturnType<typeof useJobFormState>['form']
  jobType: JobType
  milestones: Milestone[]
  screeningQuestions: ScreeningQuestionForm[]
  onBack: () => void
}) {
  return (
    <div className="bg-white rounded-xl shadow-card p-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-heading">Preview (as freelancers will see it)</h2>
        <Button variant="outline" size="sm" onClick={onBack}>Back to Edit</Button>
      </div>
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-heading">{form.title || 'Untitled Job'}</h1>
            <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${
              jobType === 'fixed_price' ? 'bg-blue-100 text-blue-700' :
              jobType === 'hourly' ? 'bg-purple-100 text-purple-700' :
              'bg-green-100 text-green-700'
            }`}>
              {jobType === 'fixed_price' ? 'Fixed Price' : jobType === 'hourly' ? 'Hourly' : 'Monthly Salary'}
            </span>
          </div>
          <p className="text-sm text-neutral-500">{form.country || 'Algeria'}</p>
        </div>

        {/* Budget/Rate info */}
        <div className="bg-neutral-50 rounded-lg p-4">
          {jobType === 'fixed_price' && (
            <div className="space-y-1">
              {form.budget_amount && <p className="font-semibold text-heading">Budget: ${form.budget_amount}</p>}
              {form.deadline && <p className="text-sm text-neutral-600">Deadline: {form.deadline}</p>}
            </div>
          )}
          {jobType === 'hourly' && (
            <div className="space-y-1">
              {(form.hourly_rate_min || form.hourly_rate_max) && (
                <p className="font-semibold text-heading">
                  Rate: ${form.hourly_rate_min || '?'} – ${form.hourly_rate_max || '?'}/hr
                </p>
              )}
              {form.hours_per_week && <p className="text-sm text-neutral-600">{form.hours_per_week} hrs/week</p>}
              {form.estimated_duration && <p className="text-sm text-neutral-600">Duration: {form.estimated_duration}</p>}
            </div>
          )}
          {jobType === 'monthly_salary' && (
            <div className="space-y-1">
              {form.monthly_rate && <p className="font-semibold text-heading">Salary: ${form.monthly_rate}/month</p>}
              {form.contract_duration && <p className="text-sm text-neutral-600">Duration: {form.contract_duration}</p>}
              {form.trial_period_days && <p className="text-sm text-neutral-600">Trial: {form.trial_period_days} days</p>}
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <h3 className="font-semibold text-heading mb-2">Description</h3>
          <p className="text-neutral-700 whitespace-pre-wrap">{form.description || 'No description provided.'}</p>
        </div>

        {/* Skills */}
        {form.skills.length > 0 && (
          <div>
            <h3 className="font-semibold text-heading mb-2">Required Skills</h3>
            <div className="flex flex-wrap gap-2">
              {form.skills.map(s => (
                <span key={s} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">{s}</span>
              ))}
            </div>
          </div>
        )}

        {/* Milestones */}
        {jobType === 'fixed_price' && milestones.length > 0 && (
          <div>
            <h3 className="font-semibold text-heading mb-2">Milestones</h3>
            <div className="space-y-2">
              {milestones.map((m, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-neutral-50 rounded-lg">
                  <span className="text-sm">{m.title || `Milestone ${i + 1}`}</span>
                  <span className="font-semibold text-sm">${m.amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Screening Questions */}
        {screeningQuestions.length > 0 && (
          <div>
            <h3 className="font-semibold text-heading mb-2">Screening Questions</h3>
            <div className="space-y-3">
              {screeningQuestions.map((sq, i) => (
                <div key={i} className="p-3 border border-neutral-200 rounded-lg">
                  <p className="text-sm font-medium text-heading mb-1">{sq.question_text || `Question ${i + 1}`}</p>
                  <p className="text-xs text-neutral-500 capitalize">{sq.question_type.replace('_', ' ')}</p>
                  {sq.question_type === 'multiple_choice' && sq.options.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {sq.options.map((opt, oi) => (
                        <label key={oi} className="flex items-center gap-2 text-sm text-neutral-700">
                          <input type="radio" disabled className="accent-primary" />
                          {opt}
                        </label>
                      ))}
                    </div>
                  )}
                  {sq.question_type === 'yes_no' && (
                    <div className="mt-2 flex gap-3">
                      <label className="flex items-center gap-1 text-sm text-neutral-700">
                        <input type="radio" disabled /> Yes
                      </label>
                      <label className="flex items-center gap-1 text-sm text-neutral-700">
                        <input type="radio" disabled /> No
                      </label>
                    </div>
                  )}
                  {sq.question_type === 'free_text' && (
                    <textarea disabled rows={2} className="mt-2 w-full px-3 py-2 text-sm border border-neutral-200 rounded resize-none bg-neutral-50" placeholder="Applicant's answer..." />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Form state hook ───────────────────────────────────────────────────────

function useJobFormState(initialJob?: JobListing & { screening_questions: ScreeningQuestion[] }) {
  const form = {
    title: useState(initialJob?.title ?? ''),
    description: useState(initialJob?.description ?? ''),
    country: useState(initialJob?.country ?? 'Algeria'),
    skills: useState<string[]>(initialJob?.skills ?? []),
    // Fixed-price
    budget_amount: useState(initialJob?.budget_amount?.toString() ?? ''),
    deadline: useState(initialJob?.deadline ?? ''),
    // Hourly
    hourly_rate_min: useState(initialJob?.hourly_rate_min?.toString() ?? ''),
    hourly_rate_max: useState(initialJob?.hourly_rate_max?.toString() ?? ''),
    hours_per_week: useState(initialJob?.hours_per_week?.toString() ?? ''),
    estimated_duration: useState(initialJob?.estimated_duration ?? ''),
    // Monthly salary
    monthly_rate: useState(initialJob?.monthly_rate?.toString() ?? ''),
    contract_duration: useState(initialJob?.contract_duration ?? ''),
    trial_period_days: useState(initialJob?.trial_period_days?.toString() ?? ''),
  }

  return {
    form: {
      title: form.title[0],
      description: form.description[0],
      country: form.country[0],
      skills: form.skills[0],
      budget_amount: form.budget_amount[0],
      deadline: form.deadline[0],
      hourly_rate_min: form.hourly_rate_min[0],
      hourly_rate_max: form.hourly_rate_max[0],
      hours_per_week: form.hours_per_week[0],
      estimated_duration: form.estimated_duration[0],
      monthly_rate: form.monthly_rate[0],
      contract_duration: form.contract_duration[0],
      trial_period_days: form.trial_period_days[0],
    },
    setters: {
      title: form.title[1],
      description: form.description[1],
      country: form.country[1],
      skills: form.skills[1],
      budget_amount: form.budget_amount[1],
      deadline: form.deadline[1],
      hourly_rate_min: form.hourly_rate_min[1],
      hourly_rate_max: form.hourly_rate_max[1],
      hours_per_week: form.hours_per_week[1],
      estimated_duration: form.estimated_duration[1],
      monthly_rate: form.monthly_rate[1],
      contract_duration: form.contract_duration[1],
      trial_period_days: form.trial_period_days[1],
    },
  }
}

// ── Main Component ────────────────────────────────────────────────────────

export function JobForm({ initialJob, mode }: JobFormProps) {
  const router = useRouter()
  const [jobType, setJobType] = useState<JobType>(initialJob?.job_type ?? 'fixed_price')
  const [showPreview, setShowPreview] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form fields
  const [title, setTitle] = useState(initialJob?.title ?? '')
  const [description, setDescription] = useState(initialJob?.description ?? '')
  const [country] = useState(initialJob?.country ?? 'Algeria')
  const [skills, setSkills] = useState<string[]>(initialJob?.skills ?? [])
  const [skillInput, setSkillInput] = useState('')
  const [skillSuggestions, setSkillSuggestions] = useState<Skill[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const skillDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Fixed-price fields
  const [budgetAmount, setBudgetAmount] = useState(initialJob?.budget_amount?.toString() ?? '')
  const [deadline, setDeadline] = useState(initialJob?.deadline ?? '')
  const [milestones, setMilestones] = useState<Milestone[]>(
    (initialJob?.milestones as Milestone[] | undefined) ?? []
  )

  // Hourly fields
  const [hourlyRateMin, setHourlyRateMin] = useState(initialJob?.hourly_rate_min?.toString() ?? '')
  const [hourlyRateMax, setHourlyRateMax] = useState(initialJob?.hourly_rate_max?.toString() ?? '')
  const [hoursPerWeek, setHoursPerWeek] = useState(initialJob?.hours_per_week?.toString() ?? '')
  const [estimatedDuration, setEstimatedDuration] = useState(initialJob?.estimated_duration ?? '')

  // Monthly salary fields
  const [monthlyRate, setMonthlyRate] = useState(initialJob?.monthly_rate?.toString() ?? '')
  const [contractDuration, setContractDuration] = useState(initialJob?.contract_duration ?? '')
  const [trialPeriodDays, setTrialPeriodDays] = useState(initialJob?.trial_period_days?.toString() ?? '')

  // Screening questions
  const [screeningQuestions, setScreeningQuestions] = useState<ScreeningQuestionForm[]>(
    initialJob?.screening_questions?.map(sq => ({
      question_text: sq.question_text,
      question_type: sq.question_type,
      options: (sq.options as string[] | null) ?? [],
    })) ?? []
  )

  // ── Skill autocomplete ──────────────────────────────────────────────────

  useEffect(() => {
    if (skillInput.length < 2) { setSkillSuggestions([]); return }
    if (skillDebounce.current) clearTimeout(skillDebounce.current)
    skillDebounce.current = setTimeout(async () => {
      const res = await fetch(`/api/skills?q=${encodeURIComponent(skillInput)}`)
      const data = await res.json()
      setSkillSuggestions(data.skills || [])
      setShowSuggestions(true)
    }, 200)
  }, [skillInput])

  function addSkill(skillName: string) {
    const trimmed = skillName.trim()
    if (!trimmed || skills.includes(trimmed) || skills.length >= 20) return
    setSkills(prev => [...prev, trimmed])
    setSkillInput('')
    setSkillSuggestions([])
    setShowSuggestions(false)
  }

  function removeSkill(skillName: string) {
    setSkills(prev => prev.filter(s => s !== skillName))
  }

  // ── Milestone helpers ───────────────────────────────────────────────────

  function addMilestone() {
    setMilestones(prev => [...prev, { title: '', amount: 0 }])
  }

  function updateMilestone(idx: number, field: keyof Milestone, value: string | number) {
    setMilestones(prev => prev.map((m, i) => i === idx ? { ...m, [field]: value } : m))
  }

  function removeMilestone(idx: number) {
    setMilestones(prev => prev.filter((_, i) => i !== idx))
  }

  // ── Screening question helpers ──────────────────────────────────────────

  function addScreeningQuestion() {
    if (screeningQuestions.length >= 5) return
    setScreeningQuestions(prev => [...prev, { question_text: '', question_type: 'free_text', options: [] }])
  }

  function updateScreeningQuestion(idx: number, field: keyof ScreeningQuestionForm, value: string | string[]) {
    setScreeningQuestions(prev => prev.map((sq, i) => {
      if (i !== idx) return sq
      const updated = { ...sq, [field]: value }
      // Reset options when type changes away from multiple_choice
      if (field === 'question_type' && value !== 'multiple_choice') {
        updated.options = []
      }
      return updated
    }))
  }

  function addOption(sqIdx: number) {
    setScreeningQuestions(prev => prev.map((sq, i) =>
      i === sqIdx ? { ...sq, options: [...sq.options, ''] } : sq
    ))
  }

  function updateOption(sqIdx: number, optIdx: number, value: string) {
    setScreeningQuestions(prev => prev.map((sq, i) =>
      i === sqIdx ? { ...sq, options: sq.options.map((o, oi) => oi === optIdx ? value : o) } : sq
    ))
  }

  function removeOption(sqIdx: number, optIdx: number) {
    setScreeningQuestions(prev => prev.map((sq, i) =>
      i === sqIdx ? { ...sq, options: sq.options.filter((_, oi) => oi !== optIdx) } : sq
    ))
  }

  function removeScreeningQuestion(idx: number) {
    setScreeningQuestions(prev => prev.filter((_, i) => i !== idx))
  }

  // ── Submit ──────────────────────────────────────────────────────────────

  async function handleSubmit(status: 'draft' | 'published') {
    setError('')
    if (!title || title.length < 3) {
      setError('Title must be at least 3 characters')
      return
    }
    if (!description) {
      setError('Description is required')
      return
    }

    setLoading(true)
    try {
      const payload = {
        title,
        description,
        job_type: jobType,
        status,
        skills,
        country,
        screening_questions: screeningQuestions.map(sq => ({
          question_text: sq.question_text,
          question_type: sq.question_type,
          options: sq.question_type === 'multiple_choice' ? sq.options : null,
        })),
        // Type-specific fields
        ...(jobType === 'fixed_price' && {
          budget_amount: budgetAmount ? parseFloat(budgetAmount) : null,
          deadline: deadline || null,
          milestones: milestones.filter(m => m.title),
        }),
        ...(jobType === 'hourly' && {
          hourly_rate_min: hourlyRateMin ? parseFloat(hourlyRateMin) : null,
          hourly_rate_max: hourlyRateMax ? parseFloat(hourlyRateMax) : null,
          hours_per_week: hoursPerWeek ? parseInt(hoursPerWeek) : null,
          estimated_duration: estimatedDuration || null,
        }),
        ...(jobType === 'monthly_salary' && {
          monthly_rate: monthlyRate ? parseFloat(monthlyRate) : null,
          contract_duration: contractDuration || null,
          trial_period_days: trialPeriodDays ? parseInt(trialPeriodDays) : null,
        }),
      }

      const url = mode === 'edit' && initialJob
        ? `/api/company/jobs/${initialJob.id}`
        : '/api/company/jobs'
      const method = mode === 'edit' ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save job')
        return
      }
      router.push('/company/jobs')
      router.refresh()
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  // ── Preview state for JobPreview component ──────────────────────────────
  const previewForm = {
    title, description, country, skills, budget_amount: budgetAmount, deadline,
    hourly_rate_min: hourlyRateMin, hourly_rate_max: hourlyRateMax,
    hours_per_week: hoursPerWeek, estimated_duration: estimatedDuration,
    monthly_rate: monthlyRate, contract_duration: contractDuration, trial_period_days: trialPeriodDays,
  }

  if (showPreview) {
    return (
      <JobPreview
        form={previewForm}
        jobType={jobType}
        milestones={milestones}
        screeningQuestions={screeningQuestions}
        onBack={() => setShowPreview(false)}
      />
    )
  }

  // ── Render Form ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-8">
      {/* Job Type Selector */}
      <div className="bg-white rounded-xl shadow-card p-6">
        <h2 className="text-base font-semibold text-heading mb-4">Job Type</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {([
            { type: 'fixed_price' as JobType, label: 'Fixed Price', desc: 'Pay a set amount for the whole project' },
            { type: 'hourly' as JobType, label: 'Hourly', desc: 'Pay by the hour for ongoing work' },
            { type: 'monthly_salary' as JobType, label: 'Monthly Salary', desc: 'Full-time or part-time employment' },
          ] as const).map(({ type, label, desc }) => (
            <button
              key={type}
              type="button"
              onClick={() => setJobType(type)}
              className={`p-4 rounded-lg border-2 text-left transition-all ${
                jobType === type
                  ? 'border-primary bg-primary/5'
                  : 'border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <p className={`font-semibold text-sm ${jobType === type ? 'text-primary' : 'text-heading'}`}>{label}</p>
              <p className="text-xs text-neutral-500 mt-1">{desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Common Fields */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-5">
        <h2 className="text-base font-semibold text-heading">Job Details</h2>

        <Input
          label="Job Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g. Senior React Developer needed for fintech app"
          required
        />

        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={6}
            placeholder="Describe the project, responsibilities, requirements, and any other relevant details..."
            className="w-full px-4 py-3 rounded border border-neutral-200 bg-white text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary resize-y"
          />
        </div>

        {/* Skills */}
        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Required Skills</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {skills.map(s => (
              <span key={s} className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                {s}
                <button type="button" onClick={() => removeSkill(s)} className="hover:text-primary-dark ml-1 font-bold">&times;</button>
              </span>
            ))}
          </div>
          <div className="relative">
            <input
              type="text"
              value={skillInput}
              onChange={e => setSkillInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') { e.preventDefault(); if (skillInput.trim()) addSkill(skillInput) }
                if (e.key === 'Escape') setShowSuggestions(false)
              }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder={skills.length >= 20 ? 'Max 20 skills reached' : 'Type to search skills...'}
              disabled={skills.length >= 20}
              className="w-full px-4 py-3 rounded border border-neutral-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {showSuggestions && skillSuggestions.length > 0 && (
              <div className="absolute z-10 w-full bg-white border border-neutral-200 rounded-lg shadow-lg mt-1 max-h-40 overflow-y-auto">
                {skillSuggestions.map(skill => (
                  <button
                    key={skill.id}
                    type="button"
                    onMouseDown={() => addSkill(skill.name)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-neutral-50"
                  >
                    {skill.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-1">Press Enter to add a custom skill or select from suggestions</p>
        </div>

        {/* Country (non-editable, defaulted to Algeria) */}
        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Country</label>
          <input
            type="text"
            value={country}
            disabled
            className="w-full px-4 py-3 rounded border border-neutral-200 bg-neutral-50 text-sm text-neutral-500 cursor-not-allowed"
          />
          <p className="text-xs text-neutral-500 mt-1">FreelanceHub Phase 1 serves Algerian freelancers only</p>
        </div>
      </div>

      {/* Type-specific Fields */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-5">
        <h2 className="text-base font-semibold text-heading">
          {jobType === 'fixed_price' ? 'Budget & Timeline' : jobType === 'hourly' ? 'Rate & Schedule' : 'Compensation'}
        </h2>

        {jobType === 'fixed_price' && (
          <>
            <Input
              label="Total Budget (USD)"
              type="number"
              min="1"
              value={budgetAmount}
              onChange={e => setBudgetAmount(e.target.value)}
              placeholder="e.g. 5000"
            />
            <Input
              label="Deadline"
              type="date"
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
            />
            {/* Milestones */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-heading">Milestones (optional)</label>
                <Button type="button" variant="outline" size="sm" onClick={addMilestone}>
                  + Add Milestone
                </Button>
              </div>
              {milestones.length === 0 && (
                <p className="text-sm text-neutral-500">No milestones added. Click "Add Milestone" to break the project into phases.</p>
              )}
              <div className="space-y-3">
                {milestones.map((m, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={m.title}
                        onChange={e => updateMilestone(i, 'title', e.target.value)}
                        placeholder={`Milestone ${i + 1} title`}
                        className="w-full px-3 py-2 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div className="w-32">
                      <input
                        type="number"
                        value={m.amount}
                        onChange={e => updateMilestone(i, 'amount', parseFloat(e.target.value) || 0)}
                        placeholder="Amount"
                        className="w-full px-3 py-2 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMilestone(i)}
                      className="mt-2 text-red-500 hover:text-red-700 text-sm font-medium"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {jobType === 'hourly' && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Min Rate (USD/hr)"
                type="number"
                min="1"
                value={hourlyRateMin}
                onChange={e => setHourlyRateMin(e.target.value)}
                placeholder="e.g. 25"
              />
              <Input
                label="Max Rate (USD/hr)"
                type="number"
                min="1"
                value={hourlyRateMax}
                onChange={e => setHourlyRateMax(e.target.value)}
                placeholder="e.g. 50"
              />
            </div>
            <Input
              label="Hours per Week"
              type="number"
              min="1"
              max="40"
              value={hoursPerWeek}
              onChange={e => setHoursPerWeek(e.target.value)}
              placeholder="e.g. 20"
            />
            <Input
              label="Estimated Duration"
              value={estimatedDuration}
              onChange={e => setEstimatedDuration(e.target.value)}
              placeholder="e.g. 3-6 months"
            />
          </>
        )}

        {jobType === 'monthly_salary' && (
          <>
            <Input
              label="Monthly Rate (USD)"
              type="number"
              min="1"
              value={monthlyRate}
              onChange={e => setMonthlyRate(e.target.value)}
              placeholder="e.g. 3000"
            />
            <Input
              label="Contract Duration"
              value={contractDuration}
              onChange={e => setContractDuration(e.target.value)}
              placeholder="e.g. 12 months, Indefinite"
            />
            <Input
              label="Trial Period (days, optional)"
              type="number"
              min="0"
              value={trialPeriodDays}
              onChange={e => setTrialPeriodDays(e.target.value)}
              placeholder="e.g. 30"
            />
          </>
        )}
      </div>

      {/* Screening Questions */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-heading">Screening Questions</h2>
            <p className="text-xs text-neutral-500 mt-0.5">Add up to 5 questions for applicants to answer ({screeningQuestions.length}/5)</p>
          </div>
          {screeningQuestions.length < 5 && (
            <Button type="button" variant="outline" size="sm" onClick={addScreeningQuestion}>
              + Add Question
            </Button>
          )}
        </div>

        {screeningQuestions.length === 0 && (
          <p className="text-sm text-neutral-500">No screening questions. Click "Add Question" to filter applicants.</p>
        )}

        <div className="space-y-4">
          {screeningQuestions.map((sq, sqIdx) => (
            <div key={sqIdx} className="p-4 border border-neutral-200 rounded-lg space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <input
                    type="text"
                    value={sq.question_text}
                    onChange={e => updateScreeningQuestion(sqIdx, 'question_text', e.target.value)}
                    placeholder={`Question ${sqIdx + 1}`}
                    className="w-full px-3 py-2 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeScreeningQuestion(sqIdx)}
                  className="text-red-500 hover:text-red-700 text-sm font-medium shrink-0 mt-2"
                >
                  Remove
                </button>
              </div>

              <div>
                <label className="block text-xs text-neutral-500 mb-1">Answer type</label>
                <select
                  value={sq.question_type}
                  onChange={e => updateScreeningQuestion(sqIdx, 'question_type', e.target.value as ScreeningQuestionType)}
                  className="px-3 py-2 rounded border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="free_text">Free Text</option>
                  <option value="yes_no">Yes / No</option>
                  <option value="multiple_choice">Multiple Choice</option>
                </select>
              </div>

              {sq.question_type === 'multiple_choice' && (
                <div>
                  <label className="block text-xs text-neutral-500 mb-2">Answer options</label>
                  <div className="space-y-2">
                    {sq.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={opt}
                          onChange={e => updateOption(sqIdx, optIdx, e.target.value)}
                          placeholder={`Option ${optIdx + 1}`}
                          className="flex-1 px-3 py-1.5 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <button type="button" onClick={() => removeOption(sqIdx, optIdx)} className="text-red-400 hover:text-red-600 text-sm">&times;</button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addOption(sqIdx)}
                      className="text-sm text-primary hover:underline"
                    >
                      + Add option
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-8">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowPreview(true)}
        >
          Preview Job
        </Button>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="secondary"
            loading={loading}
            onClick={() => handleSubmit('draft')}
          >
            Save as Draft
          </Button>
          <Button
            type="button"
            variant="primary"
            loading={loading}
            onClick={() => handleSubmit('published')}
          >
            {mode === 'edit' && initialJob?.status === 'published' ? 'Save Changes' : 'Publish Job'}
          </Button>
        </div>
      </div>
    </div>
  )
}
