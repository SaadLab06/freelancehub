import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'
import { users } from './users'

export const kycStatusEnum = pgEnum('kyc_status', [
  'draft',
  'pending_review',
  'approved',
  'rejected',
  'more_info_requested',
])

export const kycDocumentTypeEnum = pgEnum('kyc_document_type', [
  'national_id_front',
  'national_id_back',
  'selfie',
])

export const kycNotificationTypeEnum = pgEnum('kyc_notification_type', [
  'kyc_approved',
  'kyc_rejected',
  'kyc_more_info',
  'kyc_submitted',
])

export const kycSubmissions = pgTable('kyc_submissions', {
  id: uuid('id').primaryKey().defaultRandom(),
  freelancer_id: uuid('freelancer_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  status: kycStatusEnum('status').notNull().default('draft'),
  admin_notes: text('admin_notes'),
  admin_checklist: text('admin_checklist').array().default([]),
  submitted_at: timestamp('submitted_at', { withTimezone: true }),
  reviewed_at: timestamp('reviewed_at', { withTimezone: true }),
  reviewed_by: uuid('reviewed_by').references(() => users.id),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const kycDocuments = pgTable(
  'kyc_documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    submission_id: uuid('submission_id')
      .notNull()
      .references(() => kycSubmissions.id, { onDelete: 'cascade' }),
    document_type: kycDocumentTypeEnum('document_type').notNull(),
    storage_path: text('storage_path').notNull(),
    file_name: text('file_name').notNull(),
    file_size: integer('file_size').notNull(),
    mime_type: text('mime_type').notNull(),
    is_flagged: boolean('is_flagged').default(false),
    flag_reason: text('flag_reason'),
    created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    submissionDocTypeUnique: unique().on(table.submission_id, table.document_type),
  })
)

export const kycNotifications = pgTable('kyc_notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: kycNotificationTypeEnum('type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  is_read: boolean('is_read').default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})
