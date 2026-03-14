import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { UserRole } from '@freelancehub/database'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: UserRole } | null, error: unknown }

  if (userData?.role !== 'admin') {
    // Redirect non-admins to their appropriate dashboard
    if (userData?.role === 'company') {
      redirect('/company/dashboard')
    } else {
      redirect('/freelancer/dashboard')
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex">
      {/* Admin sidebar */}
      <aside className="w-56 bg-white border-r border-neutral-200 flex flex-col">
        <div className="px-4 py-5 border-b border-neutral-200">
          <span className="text-base font-bold text-neutral-900">FreelanceHub</span>
          <p className="text-xs text-neutral-500 mt-0.5">Admin Panel</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          <Link
            href="/admin/kyc"
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
          >
            <svg className="w-4 h-4 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            KYC Reviews
          </Link>
        </nav>
        <div className="px-4 py-4 border-t border-neutral-200">
          <p className="text-xs text-neutral-400">Logged in as admin</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
