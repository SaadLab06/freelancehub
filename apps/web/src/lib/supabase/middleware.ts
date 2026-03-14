import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database, UserRole } from '@freelancehub/database'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Protected routes: admin, company, and freelancer areas
  const isProtectedAdmin = request.nextUrl.pathname.startsWith('/admin')
  const isProtectedCompany = request.nextUrl.pathname.startsWith('/company')
  const isProtectedFreelancer = request.nextUrl.pathname.startsWith('/freelancer')
  const isAuthPage = /^\/(login|signup|verify-email|reset-password|logout)/.test(request.nextUrl.pathname)

  if ((isProtectedAdmin || isProtectedCompany || isProtectedFreelancer) && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Admin route protection: only admin role can access /admin/*
  if (user && isProtectedAdmin) {
    const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
    const role = (data as { role: UserRole } | null)?.role
    if (role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = role === 'company' ? '/company/dashboard' : '/freelancer/dashboard'
      return NextResponse.redirect(url)
    }
  }

  // Role-based route protection
  if (user && isProtectedCompany) {
    const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
    const role = (data as { role: UserRole } | null)?.role
    if (role !== 'company') {
      const url = request.nextUrl.clone()
      url.pathname = role === 'admin' ? '/admin/kyc' : '/freelancer/dashboard'
      return NextResponse.redirect(url)
    }
  }

  if (user && isProtectedFreelancer) {
    const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
    const role = (data as { role: UserRole } | null)?.role
    if (role !== 'freelancer') {
      const url = request.nextUrl.clone()
      url.pathname = role === 'admin' ? '/admin/kyc' : '/company/dashboard'
      return NextResponse.redirect(url)
    }
  }

  // Redirect authenticated users away from auth pages
  if (user && isAuthPage && !request.nextUrl.pathname.includes('/auth/callback')) {
    const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
    const role = (data as { role: UserRole } | null)?.role
    const url = request.nextUrl.clone()
    if (role === 'admin') {
      url.pathname = '/admin/kyc'
    } else if (role === 'company') {
      url.pathname = '/company/dashboard'
    } else {
      url.pathname = '/freelancer/dashboard'
    }
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
