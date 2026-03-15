import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  numeric,
  date,
  jsonb,
  timestamp,
  unique,
  index,
} from 'drizzle-orm/pg-core'
import { companyProfiles } from './companies'
import { freelancerProfiles } from './freelancers'

export const jobTypeEnum = pgEnum('job_type', ['fixed_price', 'hourly', 'monthly_salary'])

export const jobStatusEnum = pgEnum('job_status', ['draft', 'published', 'closed'])

export const screeningQuestionTypeEnum = pgEnum('screening_question_type', [
  'free_text',
  'yes_no',
  'multiple_choice',
])

export const jobListings = pgTable(
  'job_listings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    company_id: uuid('company_id')
      .notNull()
      .references(() => companyProfiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    job_type: jobTypeEnum('job_type').notNull(),
    status: jobStatusEnum('status').notNull().default('draft'),
    slug: text('slug').unique().notNull(),
    skills: text('skills').array().default([]),
    country: text('country').default('Algeria'),

    // Fixed-price fields
    budget_amount: numeric('budget_amount'),
    deadline: date('deadline'),
    milestones: jsonb('milestones').default([]),

    // Hourly fields
    hourly_rate_min: numeric('hourly_rate_min'),
    hourly_rate_max: numeric('hourly_rate_max'),
    hours_per_week: integer('hours_per_week'),
    estimated_duration: text('estimated_duration'),

    // Monthly salary fields
    monthly_rate: numeric('monthly_rate'),
    contract_duration: text('contract_duration'),
    trial_period_days: integer('trial_period_days'),

    published_at: timestamp('published_at', { withTimezone: true }),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdIdx: index('idx_job_listings_company_id').on(table.company_id),
    statusPubAtIdx: index('idx_job_listings_status_pub_at').on(
      table.status,
      table.published_at.desc()
    ),
    slugIdx: index('idx_job_listings_slug').on(table.slug),
  })
)

export const screeningQuestions = pgTable(
  'screening_questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    job_id: uuid('job_id')
      .notNull()
      .references(() => jobListings.id, { onDelete: 'cascade' }),
    question_text: text('question_text').notNull(),
    question_type: screeningQuestionTypeEnum('question_type').notNull(),
    options: jsonb('options'),
    sort_order: integer('sort_order').notNull().default(0),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    jobIdSortOrderIdx: index('idx_screening_questions_job_id').on(table.job_id, table.sort_order),
  })
)

export const jobBookmarks = pgTable(
  'job_bookmarks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    freelancer_id: uuid('freelancer_id')
      .notNull()
      .references(() => freelancerProfiles.id, { onDelete: 'cascade' }),
    job_id: uuid('job_id')
      .notNull()
      .references(() => jobListings.id, { onDelete: 'cascade' }),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    freelancerJobUnique: unique().on(table.freelancer_id, table.job_id),
    freelancerIdx: index('idx_job_bookmarks_freelancer').on(table.freelancer_id),
    jobIdx: index('idx_job_bookmarks_job').on(table.job_id),
  })
)
