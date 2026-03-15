import { pgTable, pgEnum, uuid, text, boolean, numeric, timestamp } from 'drizzle-orm/pg-core'
import { users } from './users'

export const availabilityStatusEnum = pgEnum('availability_status', ['available', 'not_available'])

export const freelancerProfiles = pgTable('freelancer_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  full_name: text('full_name').notNull(),
  username: text('username').notNull().unique(),
  country: text('country').notNull().default('Algeria'),
  skills: text('skills').array().default([]),
  hourly_rate: numeric('hourly_rate', { precision: 10, scale: 2 }),
  bio: text('bio'),
  avatar_url: text('avatar_url'),
  availability: availabilityStatusEnum('availability').notNull().default('available'),
  is_kyc_verified: boolean('is_kyc_verified').default(false),
  is_profile_complete: boolean('is_profile_complete').default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})
