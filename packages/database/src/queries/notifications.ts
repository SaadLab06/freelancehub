import { eq, and, inArray, desc, count } from 'drizzle-orm'
import type { Database } from '../db'
import { kycNotifications } from '../schema'
import type { KycNotificationType } from '../types'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetNotificationsInput {
  userId: string
  unreadOnly?: boolean
}

export interface GetUnreadCountInput {
  userId: string
}

export interface MarkNotificationsReadInput {
  notificationIds: string[]
  userId: string
}

export interface MarkAllNotificationsReadInput {
  userId: string
}

export interface InsertNotificationInput {
  userId: string
  type: KycNotificationType
  title: string
  message: string
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface NotificationResult {
  id: string
  user_id: string
  type: KycNotificationType
  title: string
  message: string
  is_read: boolean | null
  created_at: Date | null
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch notifications for a user, ordered by created_at desc.
 * Optionally filter to unread only.
 */
export async function getNotifications(
  db: Database,
  { userId, unreadOnly = false }: GetNotificationsInput
): Promise<NotificationResult[]> {
  const conditions = unreadOnly
    ? and(
        eq(kycNotifications.user_id, userId),
        eq(kycNotifications.is_read, false)
      )
    : eq(kycNotifications.user_id, userId)

  const rows = await db
    .select()
    .from(kycNotifications)
    .where(conditions)
    .orderBy(desc(kycNotifications.created_at))

  return rows as NotificationResult[]
}

/**
 * Count unread notifications for a user.
 */
export async function getUnreadCount(
  db: Database,
  { userId }: GetUnreadCountInput
): Promise<number> {
  const result = await db
    .select({ total: count() })
    .from(kycNotifications)
    .where(
      and(
        eq(kycNotifications.user_id, userId),
        eq(kycNotifications.is_read, false)
      )
    )
  return result[0]?.total ?? 0
}

/**
 * Mark specific notifications as read. Includes ownership check via user_id.
 */
export async function markNotificationsRead(
  db: Database,
  { notificationIds, userId }: MarkNotificationsReadInput
): Promise<void> {
  if (notificationIds.length === 0) return
  await db
    .update(kycNotifications)
    .set({ is_read: true })
    .where(
      and(
        inArray(kycNotifications.id, notificationIds),
        eq(kycNotifications.user_id, userId)
      )
    )
}

/**
 * Mark all unread notifications for a user as read.
 */
export async function markAllNotificationsRead(
  db: Database,
  { userId }: MarkAllNotificationsReadInput
): Promise<void> {
  await db
    .update(kycNotifications)
    .set({ is_read: true })
    .where(
      and(
        eq(kycNotifications.user_id, userId),
        eq(kycNotifications.is_read, false)
      )
    )
}

/**
 * Insert a new in-app notification for a user.
 */
export async function insertNotification(
  db: Database,
  { userId, type, title, message }: InsertNotificationInput
): Promise<NotificationResult> {
  const rows = await db
    .insert(kycNotifications)
    .values({
      user_id: userId,
      type,
      title,
      message,
      is_read: false,
    })
    .returning()
  return rows[0] as NotificationResult
}
