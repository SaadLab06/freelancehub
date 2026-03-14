'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AuthLayout } from '@/components/ui/AuthLayout'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

export default function VerifyEmailPage() {
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [error, setError] = useState('')

  async function handleResend() {
    setResending(true)
    setError('')
    // Get the email from session if available
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user?.email) {
      setError('No email found. Please try signing up again.')
      setResending(false)
      return
    }
    const { error } = await supabase.auth.resend({ type: 'signup', email: user.email })
    if (error) { setError(error.message); setResending(false); return }
    setResent(true)
    setResending(false)
  }

  return (
    <AuthLayout
      title="Check your email"
      subtitle="We sent you a verification link"
    >
      <div className="text-center space-y-6">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
          <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>

        <div>
          <p className="text-neutral-700 text-sm leading-relaxed">
            We sent a verification link to your email address. Click the link to activate your account and get started.
          </p>
          <p className="text-neutral-500 text-xs mt-2">
            The link expires in 24 hours. Check your spam folder if you don&apos;t see it.
          </p>
        </div>

        {resent && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-3">
            Verification email resent successfully.
          </p>
        )}
        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
        )}

        <div className="space-y-3">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleResend}
            loading={resending}
            disabled={resent}
          >
            {resent ? 'Email resent' : 'Resend verification email'}
          </Button>

          <Link href="/auth/login" className="block text-center text-sm text-primary font-medium hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  )
}
