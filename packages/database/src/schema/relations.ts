import { relations } from 'drizzle-orm'
import { users } from './users'
import { companyProfiles } from './companies'
import { freelancerProfiles } from './freelancers'
import { kycSubmissions, kycDocuments, kycNotifications } from './kyc'
import { jobListings, screeningQuestions, jobBookmarks } from './jobs'
import { portfolioProjects, portfolioAttachments } from './portfolio'

// ─── users relations ─────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ one, many }) => ({
  companyProfile: one(companyProfiles, {
    fields: [users.id],
    references: [companyProfiles.user_id],
  }),
  freelancerProfile: one(freelancerProfiles, {
    fields: [users.id],
    references: [freelancerProfiles.user_id],
  }),
  kycSubmissions: many(kycSubmissions, { relationName: 'freelancerKycSubmissions' }),
  reviewedKycSubmissions: many(kycSubmissions, { relationName: 'reviewerKycSubmissions' }),
  kycNotifications: many(kycNotifications),
}))

// ─── companyProfiles relations ────────────────────────────────────────────────

export const companyProfilesRelations = relations(companyProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [companyProfiles.user_id],
    references: [users.id],
  }),
  jobListings: many(jobListings),
}))

// ─── freelancerProfiles relations ─────────────────────────────────────────────

export const freelancerProfilesRelations = relations(freelancerProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [freelancerProfiles.user_id],
    references: [users.id],
  }),
  portfolioProjects: many(portfolioProjects),
  jobBookmarks: many(jobBookmarks),
}))

// ─── kycSubmissions relations ─────────────────────────────────────────────────

export const kycSubmissionsRelations = relations(kycSubmissions, ({ one, many }) => ({
  freelancer: one(users, {
    fields: [kycSubmissions.freelancer_id],
    references: [users.id],
    relationName: 'freelancerKycSubmissions',
  }),
  reviewer: one(users, {
    fields: [kycSubmissions.reviewed_by],
    references: [users.id],
    relationName: 'reviewerKycSubmissions',
  }),
  kycDocuments: many(kycDocuments),
}))

// ─── kycDocuments relations ───────────────────────────────────────────────────

export const kycDocumentsRelations = relations(kycDocuments, ({ one }) => ({
  submission: one(kycSubmissions, {
    fields: [kycDocuments.submission_id],
    references: [kycSubmissions.id],
  }),
}))

// ─── kycNotifications relations ───────────────────────────────────────────────

export const kycNotificationsRelations = relations(kycNotifications, ({ one }) => ({
  user: one(users, {
    fields: [kycNotifications.user_id],
    references: [users.id],
  }),
}))

// ─── jobListings relations ────────────────────────────────────────────────────

export const jobListingsRelations = relations(jobListings, ({ one, many }) => ({
  company: one(companyProfiles, {
    fields: [jobListings.company_id],
    references: [companyProfiles.id],
  }),
  screeningQuestions: many(screeningQuestions),
  jobBookmarks: many(jobBookmarks),
}))

// ─── screeningQuestions relations ─────────────────────────────────────────────

export const screeningQuestionsRelations = relations(screeningQuestions, ({ one }) => ({
  jobListing: one(jobListings, {
    fields: [screeningQuestions.job_id],
    references: [jobListings.id],
  }),
}))

// ─── jobBookmarks relations ───────────────────────────────────────────────────

export const jobBookmarksRelations = relations(jobBookmarks, ({ one }) => ({
  freelancer: one(freelancerProfiles, {
    fields: [jobBookmarks.freelancer_id],
    references: [freelancerProfiles.id],
  }),
  jobListing: one(jobListings, {
    fields: [jobBookmarks.job_id],
    references: [jobListings.id],
  }),
}))

// ─── portfolioProjects relations ──────────────────────────────────────────────

export const portfolioProjectsRelations = relations(portfolioProjects, ({ one, many }) => ({
  freelancer: one(freelancerProfiles, {
    fields: [portfolioProjects.freelancer_id],
    references: [freelancerProfiles.id],
  }),
  portfolioAttachments: many(portfolioAttachments),
}))

// ─── portfolioAttachments relations ──────────────────────────────────────────

export const portfolioAttachmentsRelations = relations(portfolioAttachments, ({ one }) => ({
  portfolioProject: one(portfolioProjects, {
    fields: [portfolioAttachments.project_id],
    references: [portfolioProjects.id],
  }),
}))
