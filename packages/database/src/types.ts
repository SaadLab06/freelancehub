export type UserRole = 'company' | 'freelancer' | 'admin'
export type AvailabilityStatus = 'available' | 'not_available'
export type KycStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'more_info_requested'
export type KycDocumentType = 'national_id_front' | 'national_id_back' | 'selfie'
export type KycAdminChecklistItem = 'blurry_photo' | 'expired_document' | 'selfie_mismatch' | 'wrong_document' | 'unreadable_text' | 'name_mismatch'

// Phase 3: Job Listings & Search
export type JobType = 'fixed_price' | 'hourly' | 'monthly_salary'
export type JobStatus = 'draft' | 'published' | 'closed'
export type ScreeningQuestionType = 'free_text' | 'yes_no' | 'multiple_choice'
export type PortfolioAttachmentType = 'image' | 'pdf' | 'link'

export interface User {
  id: string
  email: string
  role: UserRole
  email_verified: boolean
  created_at: string
  updated_at: string
}

export interface CompanyProfile {
  id: string
  user_id: string
  company_name: string
  siret: string
  industry: string | null
  description: string | null
  logo_url: string | null
  slug: string
  is_profile_complete: boolean
  job_postings_count: number
  hires_count: number
  created_at: string
  updated_at: string
}

export interface FreelancerProfile {
  id: string
  user_id: string
  full_name: string
  username: string
  country: string
  skills: string[]
  hourly_rate: number | null
  bio: string | null
  avatar_url: string | null
  availability: AvailabilityStatus
  is_kyc_verified: boolean
  is_profile_complete: boolean
  created_at: string
  updated_at: string
}

export interface Skill {
  id: string
  name: string
  category: string | null
}

export interface KycSubmission {
  id: string
  freelancer_id: string
  status: KycStatus
  admin_notes: string | null
  admin_checklist: KycAdminChecklistItem[]
  submitted_at: string | null
  reviewed_at: string | null
  reviewed_by: string | null
  created_at: string
  updated_at: string
}

export interface KycDocument {
  id: string
  submission_id: string
  document_type: KycDocumentType
  storage_path: string
  file_name: string
  file_size: number
  mime_type: string
  is_flagged: boolean
  flag_reason: string | null
  created_at: string
  updated_at: string
}

export interface KycNotification {
  id: string
  user_id: string
  type: 'kyc_approved' | 'kyc_rejected' | 'kyc_more_info' | 'kyc_submitted'
  title: string
  message: string
  is_read: boolean
  created_at: string
}

// ============================================================
// Phase 3 Interfaces
// ============================================================

export interface JobListing {
  id: string
  company_id: string
  title: string
  description: string
  job_type: JobType
  status: JobStatus
  slug: string
  skills: string[]
  country: string

  // Fixed-price fields
  budget_amount: number | null
  deadline: string | null
  milestones: { title: string; amount: number }[]

  // Hourly fields
  hourly_rate_min: number | null
  hourly_rate_max: number | null
  hours_per_week: number | null
  estimated_duration: string | null

  // Monthly salary fields
  monthly_rate: number | null
  contract_duration: string | null
  trial_period_days: number | null

  published_at: string | null
  created_at: string
  updated_at: string
}

export interface ScreeningQuestion {
  id: string
  job_id: string
  question_text: string
  question_type: ScreeningQuestionType
  options: string[] | null
  sort_order: number
  created_at: string
}

export interface JobBookmark {
  id: string
  freelancer_id: string
  job_id: string
  created_at: string
}

export interface PortfolioProject {
  id: string
  freelancer_id: string
  title: string
  description: string | null
  skills: string[]
  sort_order: number
  created_at: string
  updated_at: string
}

export interface PortfolioAttachment {
  id: string
  project_id: string
  attachment_type: PortfolioAttachmentType
  storage_path: string | null
  url: string | null
  file_name: string | null
  file_size: number | null
  mime_type: string | null
  sort_order: number
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      users: { Row: User; Insert: Omit<User, 'created_at' | 'updated_at'>; Update: Partial<User> }
      company_profiles: {
        Row: CompanyProfile
        Insert: Omit<CompanyProfile, 'id' | 'created_at' | 'updated_at' | 'job_postings_count' | 'hires_count'> & {
          job_postings_count?: number
          hires_count?: number
        }
        Update: Partial<CompanyProfile>
      }
      freelancer_profiles: {
        Row: FreelancerProfile
        Insert: Omit<FreelancerProfile, 'id' | 'created_at' | 'updated_at' | 'is_kyc_verified'> & {
          is_kyc_verified?: boolean
        }
        Update: Partial<FreelancerProfile>
      }
      skills: { Row: Skill; Insert: Omit<Skill, 'id'>; Update: Partial<Skill> }
      kyc_submissions: {
        Row: KycSubmission
        Insert: Omit<KycSubmission, 'id' | 'created_at' | 'updated_at'> & {
          status?: KycStatus
          admin_notes?: string | null
          admin_checklist?: KycAdminChecklistItem[]
          submitted_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: Partial<KycSubmission>
      }
      kyc_documents: {
        Row: KycDocument
        Insert: Omit<KycDocument, 'id' | 'created_at' | 'updated_at'> & {
          is_flagged?: boolean
          flag_reason?: string | null
        }
        Update: Partial<KycDocument>
      }
      kyc_notifications: {
        Row: KycNotification
        Insert: Omit<KycNotification, 'id' | 'created_at'> & {
          is_read?: boolean
        }
        Update: Partial<KycNotification>
      }

      // Phase 3 tables
      job_listings: {
        Row: JobListing
        Insert: Omit<JobListing, 'id' | 'created_at' | 'updated_at'> & {
          skills?: string[]
          country?: string
          milestones?: { title: string; amount: number }[]
          budget_amount?: number | null
          deadline?: string | null
          hourly_rate_min?: number | null
          hourly_rate_max?: number | null
          hours_per_week?: number | null
          estimated_duration?: string | null
          monthly_rate?: number | null
          contract_duration?: string | null
          trial_period_days?: number | null
          published_at?: string | null
          status?: JobStatus
        }
        Update: Partial<JobListing>
      }
      screening_questions: {
        Row: ScreeningQuestion
        Insert: Omit<ScreeningQuestion, 'id' | 'created_at'> & {
          sort_order?: number
          options?: string[] | null
        }
        Update: Partial<ScreeningQuestion>
      }
      job_bookmarks: {
        Row: JobBookmark
        Insert: Omit<JobBookmark, 'id' | 'created_at'>
        Update: Partial<JobBookmark>
      }
      portfolio_projects: {
        Row: PortfolioProject
        Insert: Omit<PortfolioProject, 'id' | 'created_at' | 'updated_at'> & {
          description?: string | null
          skills?: string[]
          sort_order?: number
        }
        Update: Partial<PortfolioProject>
      }
      portfolio_attachments: {
        Row: PortfolioAttachment
        Insert: Omit<PortfolioAttachment, 'id' | 'created_at'> & {
          storage_path?: string | null
          url?: string | null
          file_name?: string | null
          file_size?: number | null
          mime_type?: string | null
          sort_order?: number
        }
        Update: Partial<PortfolioAttachment>
      }
    }
  }
}
