'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

export function LoginForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()

    // Set session duration based on remember-me checkbox
    // Supabase default is controlled via storage; we track this in a cookie for middleware
    const { data, error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })

    if (error) { setError(error.message); setLoading(false); return }

    // Store remember-me preference for session expiry (7d vs 30d)
    // The actual token expiry is controlled by Supabase JWT settings
    // We set a cookie to communicate the preference to middleware
    document.cookie = `fh_remember=${rememberMe ? '30d' : '7d'}; path=/; max-age=${rememberMe ? 30 * 86400 : 7 * 86400}`

    // Redirect based on role from user metadata
    const role = data.user?.user_metadata?.role || 'freelancer'
    router.push(role === 'company' ? '/company/dashboard' : '/freelancer/dashboard')
    router.refresh()
  }

  async function handleGoogleLogin() {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Email" type="email" required value={form.email}
        onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" />
      <Input label="Password" type="password" required value={form.password}
        onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)}
            className="w-4 h-4 rounded border-neutral-300 text-primary focus:ring-primary" />
          <span className="text-sm text-neutral-600">Remember me</span>
        </label>
        <Link href="/auth/reset-password" className="text-sm text-primary hover:underline">Forgot password?</Link>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>}
      <Button type="submit" loading={loading} className="w-full" size="lg">Sign In</Button>

      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-neutral-200" /></div>
        <div className="relative text-center"><span className="bg-white px-3 text-sm text-neutral-500">or</span></div>
      </div>

      <Button type="button" variant="outline" className="w-full" size="lg" onClick={handleGoogleLogin}>
        <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
        Continue with Google
      </Button>

      <p className="text-center text-sm text-neutral-600">
        Don&apos;t have an account?{' '}
        <Link href="/auth/signup/company" className="text-primary font-medium hover:underline">Sign up</Link>
      </p>
    </form>
  )
}
