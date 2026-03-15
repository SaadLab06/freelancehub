import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  index,
} from 'drizzle-orm/pg-core'
import { freelancerProfiles } from './freelancers'

export const portfolioAttachmentTypeEnum = pgEnum('portfolio_attachment_type', [
  'image',
  'pdf',
  'link',
])

export const portfolioProjects = pgTable(
  'portfolio_projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    freelancer_id: uuid('freelancer_id')
      .notNull()
      .references(() => freelancerProfiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    skills: text('skills').array().default([]),
    sort_order: integer('sort_order').notNull().default(0),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    freelancerSortOrderIdx: index('idx_portfolio_projects_freelancer').on(
      table.freelancer_id,
      table.sort_order
    ),
  })
)

export const portfolioAttachments = pgTable('portfolio_attachments', {
  id: uuid('id').primaryKey().defaultRandom(),
  project_id: uuid('project_id')
    .notNull()
    .references(() => portfolioProjects.id, { onDelete: 'cascade' }),
  attachment_type: portfolioAttachmentTypeEnum('attachment_type').notNull(),
  storage_path: text('storage_path'),
  url: text('url'),
  file_name: text('file_name'),
  file_size: integer('file_size'),
  mime_type: text('mime_type'),
  sort_order: integer('sort_order').notNull().default(0),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
