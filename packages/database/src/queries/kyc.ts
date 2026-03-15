import { eq, and, inArray, desc, asc, sql, count } from 'drizzle-orm'
import type { Database } from '../db'
import {
  kycSubmissions,
  kycDocuments,
  freelancerProfiles,
  users,
} from '../schema'
import type { KycStatus, KycDocumentType } from '../types'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetKycSubmissionInput {
  freelancerId: string
}

export interface GetKycDocumentsInput {
  submissionId: string
}

export interface CreateKycSubmissionInput {
  freelancerId: string
}

export interface UpdateKycSubmissionStatusInput {
  submissionId: string
  status: KycStatus
  reviewedBy?: string
  adminNotes?: string | null
  adminChecklist?: string[]
  submittedAt?: Date
}

export interface UpsertKycDocumentInput {
  submissionId: string
  documentType: KycDocumentType
  storagePath: string
  fileName: string
  fileSize: number
  mimeType: string
}

export interface GetKycQueueInput {
  status?: KycStatus
  sort?: string
  page?: number
  limit?: number
}

export interface FlaggedDocumentInput {
  document_type: string
  flag_reason: string
}

export interface FlagKycDocumentsInput {
  submissionId: string
  flaggedDocuments: FlaggedDocumentInput[]
}

export interface GetFreelancerInfoForKycInput {
  submissionId: string
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface KycSubmissionResult {
  id: string
  freelancer_id: string
  status: KycStatus
  admin_notes: string | null
  admin_checklist: string[] | null
  submitted_at: Date | null
  reviewed_at: Date | null
  reviewed_by: string | null
  created_at: Date | null
  updated_at: Date | null
}

export interface KycDocumentResult {
  id: string
  submission_id: string
  document_type: KycDocumentType
  storage_path: string
  file_name: string
  file_size: number
  mime_type: string
  is_flagged: boolean | null
  flag_reason: string | null
  created_at: Date | null
  updated_at: Date | null
}

export interface KycSubmissionWithFreelancer extends KycSubmissionResult {
  freelancer: {
    full_name: string
    avatar_url: string | null
    username: string
    email: string
  }
}

export interface KycQueueResult {
  data: KycSubmissionWithFreelancer[]
  total: number
  page: number
}

export interface FreelancerInfoResult {
  userId: string
  email: string
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch a freelancer's KYC submission by their user ID.
 * Returns null if no submission exists.
 */
export async function getKycSubmission(
  db: Database,
  { freelancerId }: GetKycSubmissionInput
): Promise<KycSubmissionResult | null> {
  const rows = await db
    .select()
    .from(kycSubmissions)
    .where(eq(kycSubmissions.freelancer_id, freelancerId))
    .limit(1)
  return (rows[0] as KycSubmissionResult) ?? null
}

/**
 * Fetch all KYC documents for a submission.
 */
export async function getKycDocuments(
  db: Database,
  { submissionId }: GetKycDocumentsInput
): Promise<KycDocumentResult[]> {
  const rows = await db
    .select()
    .from(kycDocuments)
    .where(eq(kycDocuments.submission_id, submissionId))
  return rows as KycDocumentResult[]
}

/**
 * Create a new KYC submission with status='draft'.
 * Returns the created row including its generated id.
 */
export async function createKycSubmission(
  db: Database,
  { freelancerId }: CreateKycSubmissionInput
): Promise<KycSubmissionResult> {
  const rows = await db
    .insert(kycSubmissions)
    .values({ freelancer_id: freelancerId, status: 'draft' })
    .returning()
  return rows[0] as KycSubmissionResult
}

/**
 * Update a KYC submission's status and related review fields.
 * Sets reviewed_at to now() when reviewedBy is provided.
 */
export async function updateKycSubmissionStatus(
  db: Database,
  {
    submissionId,
    status,
    reviewedBy,
    adminNotes,
    adminChecklist,
    submittedAt,
  }: UpdateKycSubmissionStatusInput
): Promise<KycSubmissionResult | null> {
  const updateValues: Record<string, unknown> = { status }

  if (reviewedBy !== undefined) {
    updateValues.reviewed_by = reviewedBy
    updateValues.reviewed_at = new Date()
  }
  if (adminNotes !== undefined) {
    updateValues.admin_notes = adminNotes
  }
  if (adminChecklist !== undefined) {
    updateValues.admin_checklist = adminChecklist
  }
  if (submittedAt !== undefined) {
    updateValues.submitted_at = submittedAt
  }

  const rows = await db
    .update(kycSubmissions)
    .set(updateValues)
    .where(eq(kycSubmissions.id, submissionId))
    .returning()
  return (rows[0] as KycSubmissionResult) ?? null
}

/**
 * Upsert a KYC document record. On conflict (submission_id, document_type),
 * updates all fields and resets is_flagged=false and flag_reason=null.
 */
export async function upsertKycDocument(
  db: Database,
  {
    submissionId,
    documentType,
    storagePath,
    fileName,
    fileSize,
    mimeType,
  }: UpsertKycDocumentInput
): Promise<KycDocumentResult> {
  const rows = await db
    .insert(kycDocuments)
    .values({
      submission_id: submissionId,
      document_type: documentType,
      storage_path: storagePath,
      file_name: fileName,
      file_size: fileSize,
      mime_type: mimeType,
      is_flagged: false,
      flag_reason: null,
    })
    .onConflictDoUpdate({
      target: [kycDocuments.submission_id, kycDocuments.document_type],
      set: {
        storage_path: storagePath,
        file_name: fileName,
        file_size: fileSize,
        mime_type: mimeType,
        is_flagged: false,
        flag_reason: null,
        updated_at: new Date(),
      },
    })
    .returning()
  return rows[0] as KycDocumentResult
}

/**
 * Fetch the admin KYC queue. Returns submissions with freelancer profile joined.
 * Defaults to pending_review status, oldest-first ordering, page 1, limit 20.
 */
export async function getKycQueue(
  db: Database,
  {
    status = 'pending_review',
    sort = 'oldest',
    page = 1,
    limit = 20,
  }: GetKycQueueInput
): Promise<KycQueueResult> {
  const offset = (page - 1) * limit
  const orderDir = sort === 'oldest' ? asc : desc

  // Single query joining submissions → freelancer_profiles → users
  const rows = await db
    .select({
      // KYC submission fields
      id: kycSubmissions.id,
      freelancer_id: kycSubmissions.freelancer_id,
      status: kycSubmissions.status,
      admin_notes: kycSubmissions.admin_notes,
      admin_checklist: kycSubmissions.admin_checklist,
      submitted_at: kycSubmissions.submitted_at,
      reviewed_at: kycSubmissions.reviewed_at,
      reviewed_by: kycSubmissions.reviewed_by,
      created_at: kycSubmissions.created_at,
      updated_at: kycSubmissions.updated_at,
      // Freelancer profile fields
      full_name: freelancerProfiles.full_name,
      avatar_url: freelancerProfiles.avatar_url,
      username: freelancerProfiles.username,
      // User email
      email: users.email,
    })
    .from(kycSubmissions)
    .leftJoin(
      freelancerProfiles,
      eq(kycSubmissions.freelancer_id, freelancerProfiles.user_id)
    )
    .leftJoin(users, eq(kycSubmissions.freelancer_id, users.id))
    .where(eq(kycSubmissions.status, status))
    .orderBy(orderDir(kycSubmissions.submitted_at))
    .limit(limit)
    .offset(offset)

  // Count total matching rows
  const countResult = await db
    .select({ total: count() })
    .from(kycSubmissions)
    .where(eq(kycSubmissions.status, status))

  const total = countResult[0]?.total ?? 0

  const data: KycSubmissionWithFreelancer[] = rows.map((row) => ({
    id: row.id,
    freelancer_id: row.freelancer_id,
    status: row.status as KycStatus,
    admin_notes: row.admin_notes,
    admin_checklist: row.admin_checklist,
    submitted_at: row.submitted_at,
    reviewed_at: row.reviewed_at,
    reviewed_by: row.reviewed_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
    freelancer: {
      full_name: row.full_name ?? '',
      avatar_url: row.avatar_url ?? null,
      username: row.username ?? '',
      email: row.email ?? '',
    },
  }))

  return { data, total, page }
}

/**
 * Flag specific documents on a KYC submission.
 * For each { document_type, flag_reason }, sets is_flagged=true and flag_reason.
 */
export async function flagKycDocuments(
  db: Database,
  { submissionId, flaggedDocuments }: FlagKycDocumentsInput
): Promise<void> {
  for (const flagged of flaggedDocuments) {
    await db
      .update(kycDocuments)
      .set({ is_flagged: true, flag_reason: flagged.flag_reason })
      .where(
        and(
          eq(kycDocuments.submission_id, submissionId),
          eq(kycDocuments.document_type, flagged.document_type as KycDocumentType)
        )
      )
  }
}

/**
 * Fetch the freelancer's user ID and email for a KYC submission.
 * Used in the admin review route to send notifications.
 * Returns null if the submission or user is not found.
 */
export async function getFreelancerInfoForKyc(
  db: Database,
  { submissionId }: GetFreelancerInfoForKycInput
): Promise<FreelancerInfoResult | null> {
  const rows = await db
    .select({
      userId: users.id,
      email: users.email,
    })
    .from(kycSubmissions)
    .innerJoin(users, eq(kycSubmissions.freelancer_id, users.id))
    .where(eq(kycSubmissions.id, submissionId))
    .limit(1)

  return rows[0] ?? null
}
