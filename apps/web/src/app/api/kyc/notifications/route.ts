import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { KycNotification } from '@freelancehub/database'

// GET /api/kyc/notifications
// Query params: unread_only=true|false (default false)
// Returns: { notifications: KycNotification[], unread_count: number }
export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const unreadOnly = searchParams.get('unread_only') === 'true'

  // Use regular client — user can only read their own notifications (RLS will enforce this)
  // However since kyc_notifications table may not have RLS set up yet, use admin client with user filter
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  ) as { from: (table: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

  let query = adminClient
    .from('kyc_notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (unreadOnly) {
    query = query.eq('is_read', false)
  }

  const { data: notifications, error } = await query as {
    data: KycNotification[] | null
    error: { message: string } | null
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Count unread separately for the badge
  const { data: unreadNotifs } = await adminClient
    .from('kyc_notifications')
    .select('id')
    .eq('user_id', user.id)
    .eq('is_read', false) as { data: { id: string }[] | null, error: unknown }

  const unread_count = unreadNotifs?.length ?? 0

  return NextResponse.json({
    notifications: notifications ?? [],
    unread_count,
  })
}

// PATCH /api/kyc/notifications
// Body: { notification_ids: string[] } | { mark_all_read: true }
// Returns: { success: true }
export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  ) as { from: (table: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

  const body = await request.json() as { notification_ids?: string[]; mark_all_read?: boolean }

  if (body.mark_all_read === true) {
    const { error } = await adminClient
      .from('kyc_notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (body.notification_ids && body.notification_ids.length > 0) {
    const { error } = await adminClient
      .from('kyc_notifications')
      .update({ is_read: true })
      .in('id', body.notification_ids)
      .eq('user_id', user.id) // ensure user owns these notifications

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Provide notification_ids or mark_all_read: true' }, { status: 400 })
}
