import { pgTable, uuid, text, boolean, integer, timestamp } from 'drizzle-orm/pg-core'
import { users } from './users'

export const companyProfiles = pgTable('company_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  company_name: text('company_name').notNull(),
  siret: text('siret').notNull().unique(),
  industry: text('industry'),
  description: text('description'),
  logo_url: text('logo_url'),
  slug: text('slug').notNull().unique(),
  is_profile_complete: boolean('is_profile_complete').default(false),
  job_postings_count: integer('job_postings_count').default(0),
  hires_count: integer('hires_count').default(0),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})
