import { NextResponse } from 'next/server'
import { db, getUserRole } from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'
import { fullReindex } from '@/lib/meilisearch/sync'

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify admin role
  const userData = await getUserRole(db, { id: user.id })
  if (userData?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // NOTE: fullReindex() internally may use Supabase to fetch jobs for indexing.
  // That internal usage is acceptable — the route handler itself does not call Supabase.
  const count = await fullReindex()

  return NextResponse.json({
    message: 'Reindex complete',
    indexed: count,
  })
}
