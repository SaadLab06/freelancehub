import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      // Determine role and redirect to appropriate dashboard or profile completion
      const { data: userData } = await supabase.from('users').select('role, email_verified').eq('id', data.user.id).single()
      if ((userData as { role: string; email_verified: boolean } | null)?.role === 'company') {
        return NextResponse.redirect(`${origin}/company/dashboard`)
      }
      return NextResponse.redirect(`${origin}/freelancer/dashboard`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=callback_error`)
}
