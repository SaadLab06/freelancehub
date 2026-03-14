'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

interface ResetPasswordFormProps {
  mode: 'request' | 'confirm'
}

export function ResetPasswordForm({ mode }: ResetPasswordFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password/confirm`,
    })
    if (error) { setError(error.message); setLoading(false); return }
    setSuccess(true)
    setLoading(false)
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) { setError(error.message); setLoading(false); return }
    setSuccess(true)
    setLoading(false)
    setTimeout(() => router.push('/auth/login'), 2000)
  }

  if (mode === 'request') {
    if (success) {
      return (
        <div className="text-center space-y-4">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-sm text-neutral-700">
            Password reset link sent to <strong>{email}</strong>. Check your inbox — the link expires in 1 hour.
          </p>
          <Link href="/auth/login" className="text-primary font-medium hover:underline text-sm">Back to sign in</Link>
        </div>
      )
    }

    return (
      <form onSubmit={handleRequest} className="space-y-4">
        <Input label="Email Address" type="email" required value={email}
          onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
          hint="We'll send a password reset link to this address" />
        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}
        <Button type="submit" loading={loading} className="w-full" size="lg">Send Reset Link</Button>
        <p className="text-center text-sm text-neutral-600">
          Remember your password? <Link href="/auth/login" className="text-primary font-medium hover:underline">Sign in</Link>
        </p>
      </form>
    )
  }

  // Confirm mode — user arrived via email link
  if (success) {
    return (
      <div className="text-center space-y-4">
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-3">
          Password updated successfully! Redirecting to sign in...
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-4">
      <Input label="New Password" type="password" required value={newPassword}
        onChange={e => setNewPassword(e.target.value)}
        hint="Minimum 8 characters" />
      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}
      <Button type="submit" loading={loading} className="w-full" size="lg">Update Password</Button>
    </form>
  )
}
