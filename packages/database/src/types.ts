export type UserRole = 'company' | 'freelancer'
export type AvailabilityStatus = 'available' | 'not_available'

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
    }
  }
}
