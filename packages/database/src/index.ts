// Drizzle client
export { db } from './db'
export type { Database } from './db'

// All schema tables and enums
export * from './schema'

// All inferred types
export type {
  User,
  NewUser,
  CompanyProfile,
  NewCompanyProfile,
  FreelancerProfile,
  NewFreelancerProfile,
  Skill,
  NewSkill,
  KycSubmission,
  NewKycSubmission,
  KycDocument,
  NewKycDocument,
  KycNotification,
  NewKycNotification,
  JobListing,
  NewJobListing,
  ScreeningQuestion,
  NewScreeningQuestion,
  JobBookmark,
  NewJobBookmark,
  PortfolioProject,
  NewPortfolioProject,
  PortfolioAttachment,
  NewPortfolioAttachment,
  // Union types derived from pgEnums
  UserRole,
  AvailabilityStatus,
  KycStatus,
  KycDocumentType,
  KycNotificationType,
  JobType,
  JobStatus,
  ScreeningQuestionType,
  PortfolioAttachmentType,
  KycAdminChecklistItem,
} from './types'

// Query functions (Drizzle-based, replacing Supabase .from() calls)
export * from './queries'

// Legacy Supabase client — kept until Phase 10 migrates all routes to Drizzle
export { createSupabaseClient, createSupabaseAdminClient } from './client'
