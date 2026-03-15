import type { InferSelectModel, InferInsertModel } from 'drizzle-orm'
import {
  users,
  companyProfiles,
  freelancerProfiles,
  skills,
  kycSubmissions,
  kycDocuments,
  kycNotifications,
  jobListings,
  screeningQuestions,
  jobBookmarks,
  portfolioProjects,
  portfolioAttachments,
} from './schema'

// Users
export type User = InferSelectModel<typeof users>
export type NewUser = InferInsertModel<typeof users>

// Companies
export type CompanyProfile = InferSelectModel<typeof companyProfiles>
export type NewCompanyProfile = InferInsertModel<typeof companyProfiles>

// Freelancers
export type FreelancerProfile = InferSelectModel<typeof freelancerProfiles>
export type NewFreelancerProfile = InferInsertModel<typeof freelancerProfiles>

// Skills
export type Skill = InferSelectModel<typeof skills>
export type NewSkill = InferInsertModel<typeof skills>

// KYC
export type KycSubmission = InferSelectModel<typeof kycSubmissions>
export type NewKycSubmission = InferInsertModel<typeof kycSubmissions>
export type KycDocument = InferSelectModel<typeof kycDocuments>
export type NewKycDocument = InferInsertModel<typeof kycDocuments>
export type KycNotification = InferSelectModel<typeof kycNotifications>
export type NewKycNotification = InferInsertModel<typeof kycNotifications>

// Jobs
export type JobListing = InferSelectModel<typeof jobListings>
export type NewJobListing = InferInsertModel<typeof jobListings>
export type ScreeningQuestion = InferSelectModel<typeof screeningQuestions>
export type NewScreeningQuestion = InferInsertModel<typeof screeningQuestions>
export type JobBookmark = InferSelectModel<typeof jobBookmarks>
export type NewJobBookmark = InferInsertModel<typeof jobBookmarks>

// Portfolio
export type PortfolioProject = InferSelectModel<typeof portfolioProjects>
export type NewPortfolioProject = InferInsertModel<typeof portfolioProjects>
export type PortfolioAttachment = InferSelectModel<typeof portfolioAttachments>
export type NewPortfolioAttachment = InferInsertModel<typeof portfolioAttachments>

// ============================================================
// Union types derived from pgEnums (for component props, form validation, etc.)
// ============================================================

export type UserRole = User['role']
export type AvailabilityStatus = FreelancerProfile['availability']
export type KycStatus = KycSubmission['status']
export type KycDocumentType = KycDocument['document_type']
export type KycNotificationType = KycNotification['type']
export type JobType = JobListing['job_type']
export type JobStatus = JobListing['status']
export type ScreeningQuestionType = ScreeningQuestion['question_type']
export type PortfolioAttachmentType = PortfolioAttachment['attachment_type']

// KycAdminChecklistItem — kept as a string union for use in CHECKLIST_LABELS Record keys
// and admin review forms. admin_checklist column is TEXT[] in the schema.
export type KycAdminChecklistItem =
  | 'blurry_photo'
  | 'expired_document'
  | 'selfie_mismatch'
  | 'wrong_document'
  | 'unreadable_text'
  | 'name_mismatch'
