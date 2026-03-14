'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { CompanyProfile } from '@freelancehub/database'

interface Props {
  initialProfile: CompanyProfile | null
}

const INDUSTRIES = [
  'Technology', 'Finance & Banking', 'Healthcare', 'Retail & E-commerce',
  'Manufacturing', 'Education', 'Media & Entertainment', 'Real Estate',
  'Consulting', 'Legal', 'Marketing & Advertising', 'Other',
]

export function CompanyProfileForm({ initialProfile }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    company_name: initialProfile?.company_name || '',
    siret: initialProfile?.siret || '',
    industry: initialProfile?.industry || '',
    description: initialProfile?.description || '',
    logo_url: initialProfile?.logo_url || '',
  })
  const [siretError, setSiretError] = useState('')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string>(initialProfile?.logo_url || '')
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [logoError, setLogoError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  function validateSiret(val: string) {
    if (val && !/^\d{14}$/.test(val)) {
      setSiretError('SIRET must be exactly 14 digits')
    } else {
      setSiretError('')
    }
  }

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoError('')

    const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!ALLOWED.includes(file.type)) {
      setLogoError('Logo must be JPEG, PNG, WebP, or GIF')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoError('Logo must be smaller than 5MB')
      return
    }

    setLogoFile(file)
    // Show local preview immediately
    const reader = new FileReader()
    reader.onload = (ev) => setLogoPreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  async function uploadLogo(): Promise<string | null> {
    if (!logoFile) return form.logo_url || null
    setUploadingLogo(true)
    const fd = new FormData()
    fd.append('logo', logoFile)
    const res = await fetch('/api/company/logo-upload', { method: 'POST', body: fd })
    setUploadingLogo(false)
    if (!res.ok) {
      const d = await res.json()
      setLogoError(d.error || 'Logo upload failed')
      return null
    }
    const { url } = await res.json()
    return url
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (siretError) return
    setLoading(true)
    setError('')
    setSuccess(false)

    // Upload logo first if a new file was selected
    const logo_url = await uploadLogo()
    if (logoFile && logo_url === null) {
      // Upload failed — logoError already set
      setLoading(false)
      return
    }

    const res = await fetch('/api/company/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, logo_url }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed to save profile'); setLoading(false); return }

    setSuccess(true)
    setLoading(false)
    // Redirect to dashboard after save
    setTimeout(() => router.push('/company/dashboard'), 1000)
  }

  // Calculate completion percentage
  const fields = [form.company_name, form.siret, form.industry, form.description]
  const filled = fields.filter(Boolean).length
  const completionPct = Math.round((filled / fields.length) * 100)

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
          Required Information
          <span className="text-red-500 ml-1">*</span>
        </h2>
        <Input
          label="Company Name"
          required
          value={form.company_name}
          onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))}
          placeholder="Acme Corporation"
        />
        <Input
          label="SIRET Number"
          required
          value={form.siret}
          onChange={e => { setForm(f => ({ ...f, siret: e.target.value })); validateSiret(e.target.value) }}
          onBlur={e => validateSiret(e.target.value)}
          error={siretError}
          hint="14-digit French business registration number"
          placeholder="12345678901234"
          maxLength={14}
        />
      </div>

      {/* Section 2: Company details */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-heading border-b border-neutral-100 pb-3">Company Details</h2>
        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Industry</label>
          <select
            value={form.industry}
            onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}
            className="w-full px-4 py-3 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="">Select industry...</option>
            {INDUSTRIES.map(ind => <option key={ind} value={ind}>{ind}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-heading mb-1.5">Company Description</label>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            rows={4}
            placeholder="Describe what your company does, your culture, and what makes you great to work with..."
            className="w-full px-4 py-3 rounded border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary resize-none"
          />
        </div>
      </div>

      {/* Section 3: Company logo upload */}
      <div className="bg-white rounded-xl shadow-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-heading border-b border-neutral-100 pb-3">Company Logo</h2>
        <div className="flex items-start gap-4">
          {/* Preview */}
          <div className="w-20 h-20 rounded-xl bg-neutral-100 flex-shrink-0 flex items-center justify-center overflow-hidden">
            {logoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoPreview} alt="Logo preview" className="w-20 h-20 rounded-xl object-cover" />
            ) : (
              <span className="text-3xl text-neutral-400">&#127970;</span>
            )}
          </div>
          <div className="flex-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleLogoChange}
              className="hidden"
              id="logo-upload"
            />
            <label
              htmlFor="logo-upload"
              className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-neutral-300 rounded-lg text-sm text-neutral-600 hover:border-primary hover:text-primary cursor-pointer transition-colors"
            >
              {uploadingLogo ? 'Uploading...' : logoFile ? 'Change logo' : 'Upload logo'}
            </label>
            <p className="mt-2 text-xs text-neutral-500">JPEG, PNG, WebP or GIF. Max 5MB.</p>
            {logoError && <p className="mt-1 text-xs text-red-600">{logoError}</p>}
            {logoFile && !logoError && (
              <p className="mt-1 text-xs text-green-600">
                {logoFile.name} selected — will upload on save
              </p>
            )}
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}
      {success && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-3">Profile saved! Redirecting to dashboard...</p>}

      <Button type="submit" loading={loading || uploadingLogo} size="lg" className="w-full">
        {initialProfile?.is_profile_complete ? 'Save Changes' : 'Complete Profile & Go to Dashboard'}
      </Button>
    </form>
  )
}
