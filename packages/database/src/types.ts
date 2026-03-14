export type UserRole = 'company' | 'freelancer' | 'admin'
export type AvailabilityStatus = 'available' | 'not_available'
export type KycStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'more_info_requested'
export type KycDocumentType = 'national_id_front' | 'national_id_back' | 'selfie'
export type KycAdminChecklistItem = 'blurry_photo' | 'expired_document' | 'selfie_mismatch' | 'wrong_document' | 'unreadable_text' | 'name_mismatch'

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
    }
  }
}
