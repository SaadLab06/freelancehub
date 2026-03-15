import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { fullReindex } from '@/lib/meilisearch/sync'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify admin role
  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: string } | null, error: unknown }

  if (userData?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const count = await fullReindex()

  return NextResponse.json({
    message: 'Reindex complete',
    indexed: count,
  })
}
