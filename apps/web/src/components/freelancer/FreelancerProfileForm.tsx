'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { FreelancerProfile, Skill } from '@freelancehub/database'

interface Props {
  initialProfile: FreelancerProfile | null
}

export function FreelancerProfileForm({ initialProfile }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    full_name: initialProfile?.full_name || '',
    hourly_rate: initialProfile?.hourly_rate?.toString() || '',
    bio: initialProfile?.bio || '',
    avatar_url: initialProfile?.avatar_url || '',
    availability: initialProfile?.availability || 'available',
  })
  const [skills, setSkills] = useState<string[]>(initialProfile?.skills || [])
  const [skillInput, setSkillInput] = useState('')
  const [skillSuggestions, setSkillSuggestions] = useState<Skill[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string>(initialProfile?.avatar_url || '')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const skillInputRef = useRef<HTMLInputElement>(null)
  const suggestionDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Skill autocomplete: fetch suggestions as user types
  useEffect(() => {
    if (skillInput.length < 2) { setSkillSuggestions([]); return }
    if (suggestionDebounce.current) clearTimeout(suggestionDebounce.current)
    suggestionDebounce.current = setTimeout(async () => {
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

  function handleSkillKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (skillInput.trim()) addSkill(skillInput)
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarError('')

    const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!ALLOWED.includes(file.type)) {
      setAvatarError('Photo must be JPEG, PNG, WebP, or GIF')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Photo must be smaller than 5MB')
      return
    }

    setAvatarFile(file)
    // Show local preview immediately
    const reader = new FileReader()
    reader.onload = (ev) => setAvatarPreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  async function uploadAvatar(): Promise<string | null> {
    if (!avatarFile) return form.avatar_url || null
    setUploadingAvatar(true)
    const fd = new FormData()
    fd.append('avatar', avatarFile)
    const res = await fetch('/api/freelancer/avatar-upload', { method: 'POST', body: fd })
    setUploadingAvatar(false)
    if (!res.ok) {
      const d = await res.json()
      setAvatarError(d.error || 'Avatar upload failed')
      return null
    }
    const { url } = await res.json()
    return url
  }

  // Completion percentage
  const allFields = [form.full_name, skills.length > 0, form.hourly_rate, form.bio]
  const filled = allFields.filter(Boolean).length
  const completionPct = Math.round((filled / allFields.length) * 100)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    // Upload avatar first if a new file was selected
    const avatar_url = await uploadAvatar()
    if (avatarFile && avatar_url === null) {
      // Upload failed — avatarError already set
      setLoading(false)
      return
    }

    const res = await fetch('/api/freelancer/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, skills, avatar_url, hourly_rate: form.hourly_rate ? Number(form.hourly_rate) : null }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed to save profile'); setLoading(false); return }

    setSuccess(true)
    setLoading(false)
    setTimeout(() => router.push('/freelancer/dashboard'), 1000)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Completion indicator */}
      <div className="bg-white rounded-xl shadow-card p-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-neutral-600">Profile completion</span>
          <span className="text-sm font-bold text-primary">{completionPct}%</span>
        </div>
        <div className="w-full bg-neutral-200 rounded-full h-2">
          <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${completionPct}%` }} />
        </div>
      </div>

      {/* Section 1: Required information */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-heading border-b border-neutral-100 pb-3">
          Required Information <span className="text-red-500">*</span>
        </h2>
        <Input
          label="Full Name"
          required
          value={form.full_name}
          onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
          placeholder="Ahmed Benali"
        />

        {/* Skills with autocomplete */}
        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">
            Skills <span className="text-red-500">*</span>
            <span className="text-xs font-normal text-neutral-500 ml-2">Add at least 1 skill (up to 20)</span>
          </label>

          {/* Skill tags */}
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {skills.map(skill => (
                <span key={skill} className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                  {skill}
                  <button type="button" onClick={() => removeSkill(skill)} className="ml-1 text-primary hover:text-primary-dark font-bold leading-none">×</button>
                </span>
              ))}
            </div>
          )}

          {/* Autocomplete input */}
          <div className="relative">
            <input
              ref={skillInputRef}
              type="text"
              value={skillInput}
              onChange={e => setSkillInput(e.target.value)}
              onKeyDown={handleSkillKeyDown}
              onFocus={() => skillInput.length >= 2 && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="Type a skill (e.g. React, Python)... press Enter to add"
              className="w-full px-4 py-3 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              disabled={skills.length >= 20}
            />
            {showSuggestions && skillSuggestions.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full bg-white border border-neutral-200 rounded-lg shadow-card-hover max-h-48 overflow-y-auto">
                {skillSuggestions.map(skill => (
                  <li key={skill.id}>
                    <button
                      type="button"
                      onMouseDown={() => addSkill(skill.name)}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-neutral-50 flex items-center justify-between"
                    >
                      <span>{skill.name}</span>
                      {skill.category && <span className="text-xs text-neutral-400">{skill.category}</span>}
                    </button>
                  </li>
                ))}
                {/* Allow adding custom skill not in list */}
                {!skillSuggestions.some(s => s.name.toLowerCase() === skillInput.toLowerCase()) && (
                  <li>
                    <button
                      type="button"
                      onMouseDown={() => addSkill(skillInput)}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-primary/5 text-primary font-medium"
                    >
                      + Add &quot;{skillInput}&quot; as custom skill
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Professional details */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-heading border-b border-neutral-100 pb-3">Professional Details</h2>

        {/* Country: Algeria only per user decision */}
        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Country</label>
          <div className="w-full px-4 py-3 rounded border border-neutral-200 bg-neutral-50 text-sm text-neutral-600">
            Algeria
          </div>
          <p className="mt-1 text-xs text-neutral-500">FreelanceHub currently serves Algerian freelancers only.</p>
        </div>

        <Input
          label="Hourly Rate (EUR)"
          type="number"
          min="5"
          max="500"
          step="0.01"
          value={form.hourly_rate}
          onChange={e => setForm(f => ({ ...f, hourly_rate: e.target.value }))}
          placeholder="25.00"
          hint="Your standard hourly rate in Euros"
        />

        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Bio</label>
          <textarea
            value={form.bio}
            onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
            rows={5}
            maxLength={1000}
            placeholder="Tell companies about yourself, your experience, and what kind of projects you love..."
            className="w-full px-4 py-3 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary resize-none"
          />
          <p className="mt-1 text-xs text-neutral-500 text-right">{form.bio.length}/1000</p>
        </div>
      </div>

      {/* Section 3: Availability */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-heading border-b border-neutral-100 pb-3">Availability</h2>
        <div className="flex gap-3">
          {(['available', 'not_available'] as const).map(status => (
            <button
              key={status}
              type="button"
              onClick={() => setForm(f => ({ ...f, availability: status }))}
              className={`flex-1 py-3 px-4 rounded-lg border-2 text-sm font-medium transition-all ${
                form.availability === status
                  ? status === 'available'
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-neutral-400 bg-neutral-100 text-neutral-700'
                  : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
              }`}
            >
              {status === 'available' ? 'Available for work' : 'Not available'}
            </button>
          ))}
        </div>
      </div>

      {/* Section 4: Profile photo (avatar) — file upload to Supabase Storage */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-heading border-b border-neutral-100 pb-3">Profile Photo</h2>
        <div className="flex items-start gap-4">
          {/* Preview */}
          <div className="w-20 h-20 rounded-full bg-neutral-100 flex-shrink-0 flex items-center justify-center overflow-hidden">
            {avatarPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl text-neutral-400">
                {form.full_name ? form.full_name[0]?.toUpperCase() : '?'}
              </span>
            )}
          </div>
          <div className="flex-1">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarChange}
              className="hidden"
              id="avatar-upload"
            />
            <label
              htmlFor="avatar-upload"
              className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-neutral-300 rounded-lg text-sm text-neutral-600 hover:border-primary hover:text-primary cursor-pointer transition-colors"
            >
              {uploadingAvatar ? 'Uploading...' : avatarFile ? 'Change photo' : 'Upload photo'}
            </label>
            <p className="mt-2 text-xs text-neutral-500">JPEG, PNG, WebP or GIF. Max 5MB.</p>
            {avatarError && <p className="mt-1 text-xs text-red-600">{avatarError}</p>}
            {avatarFile && !avatarError && (
              <p className="mt-1 text-xs text-green-600">
                {avatarFile.name} selected — will upload on save
              </p>
            )}
          </div>
        </div>
        <p className="text-xs text-neutral-400 mt-2">
          Note: Portfolio media (images, PDFs) will be available in a future phase.
        </p>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}
      {success && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-3">Profile saved! Redirecting...</p>}

      <Button type="submit" loading={loading || uploadingAvatar} size="lg" className="w-full">
        {initialProfile?.is_profile_complete ? 'Save Changes' : 'Complete Profile & Go to Dashboard'}
      </Button>
    </form>
  )
}
