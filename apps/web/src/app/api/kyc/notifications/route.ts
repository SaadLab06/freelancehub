import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import {
  db,
  getNotifications,
  getUnreadCount,
  markNotificationsRead,
  markAllNotificationsRead,
} from '@freelancehub/database'

// GET /api/kyc/notifications
// Query params: unread_only=true|false (default false)
// Returns: { notifications: NotificationResult[], unread_count: number }
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const unreadOnly = searchParams.get('unread_only') === 'true'

  const notifications = await getNotifications(db, { userId: user.id, unreadOnly })
  const unread_count = await getUnreadCount(db, { userId: user.id })

  return NextResponse.json({
    notifications,
    unread_count,
  })
}

// PATCH /api/kyc/notifications
// Body: { notification_ids: string[] } | { mark_all_read: true }
// Returns: { success: true }
export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json() as { notification_ids?: string[]; mark_all_read?: boolean }

  if (body.mark_all_read === true) {
    await markAllNotificationsRead(db, { userId: user.id })
    return NextResponse.json({ success: true })
  }

  if (body.notification_ids && body.notification_ids.length > 0) {
    await markNotificationsRead(db, { notificationIds: body.notification_ids, userId: user.id })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Provide notification_ids or mark_all_read: true' }, { status: 400 })
}
