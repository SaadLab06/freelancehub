import { eq, and, asc, inArray, ne, isNotNull, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { portfolioProjects, portfolioAttachments } from '../schema'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetPortfolioProjectsInput {
  freelancerId: string
}

export interface GetPortfolioProjectCountInput {
  freelancerId: string
}

export interface CreatePortfolioProjectInput {
  freelancerId: string
  title: string
  description?: string | null
  skills?: string[]
  sortOrder?: number
}

export interface GetPortfolioProjectOwnedInput {
  projectId: string
  userId: string
}

export interface UpdatePortfolioProjectInput {
  projectId: string
  updates: {
    title?: string
    description?: string | null
    skills?: string[]
  }
}

export interface DeletePortfolioProjectInput {
  projectId: string
}

export interface InsertPortfolioAttachmentInput {
  projectId: string
  attachmentType: 'image' | 'pdf' | 'link'
  storagePath?: string | null
  url?: string | null
  fileName?: string | null
  fileSize?: number | null
  mimeType?: string | null
}

export interface DeletePortfolioAttachmentsInput {
  attachmentIds: string[]
  projectId: string
}

export interface GetPortfolioAttachmentsInput {
  projectId: string
  excludeLinks?: boolean
}

export interface GetPortfolioProjectWithAttachmentsInput {
  projectId: string
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface PortfolioAttachmentResult {
  id: string
  project_id: string
  attachment_type: 'image' | 'pdf' | 'link'
  storage_path: string | null
  url: string | null
  file_name: string | null
  file_size: number | null
  mime_type: string | null
  sort_order: number
  created_at: Date
}

export interface PortfolioProjectResult {
  id: string
  freelancer_id: string
  title: string
  description: string | null
  skills: string[] | null
  sort_order: number
  created_at: Date
  updated_at: Date
}

export interface PortfolioProjectWithAttachments extends PortfolioProjectResult {
  portfolioAttachments: PortfolioAttachmentResult[]
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch all portfolio projects for a freelancer, with their attachments.
 * Ordered by sort_order ascending.
 */
export async function getPortfolioProjects(
  db: Database,
  { freelancerId }: GetPortfolioProjectsInput
): Promise<PortfolioProjectWithAttachments[]> {
  const rows = await db.query.portfolioProjects.findMany({
    with: { portfolioAttachments: true },
    where: eq(portfolioProjects.freelancer_id, freelancerId),
    orderBy: [asc(portfolioProjects.sort_order)],
  })
  return rows as unknown as PortfolioProjectWithAttachments[]
}

/**
 * Count the number of portfolio projects for a freelancer.
 * Used to enforce the 20-project limit.
 */
export async function getPortfolioProjectCount(
  db: Database,
  { freelancerId }: GetPortfolioProjectCountInput
): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(portfolioProjects)
    .where(eq(portfolioProjects.freelancer_id, freelancerId))
  return rows[0]?.count ?? 0
}

/**
 * Insert a new portfolio project for a freelancer.
 * Returns the created row.
 */
export async function createPortfolioProject(
  db: Database,
  { freelancerId, title, description, skills, sortOrder }: CreatePortfolioProjectInput
): Promise<PortfolioProjectResult> {
  const rows = await db
    .insert(portfolioProjects)
    .values({
      freelancer_id: freelancerId,
      title,
      description: description ?? null,
      skills: skills ?? [],
      sort_order: sortOrder ?? 0,
    })
    .returning()
  return rows[0] as PortfolioProjectResult
}

/**
 * Fetch a portfolio project by its id and verify the freelancer_id matches userId.
 * Returns the project if it exists and is owned by userId, otherwise null.
 */
export async function getPortfolioProjectOwned(
  db: Database,
  { projectId, userId }: GetPortfolioProjectOwnedInput
): Promise<PortfolioProjectResult | null> {
  const rows = await db
    .select()
    .from(portfolioProjects)
    .where(eq(portfolioProjects.id, projectId))
    .limit(1)

  const project = rows[0] as PortfolioProjectResult | undefined
  if (!project) return null
  if (project.freelancer_id !== userId) return null
  return project
}

/**
 * Update writable fields on a portfolio project.
 * Returns the updated row.
 */
export async function updatePortfolioProject(
  db: Database,
  { projectId, updates }: UpdatePortfolioProjectInput
): Promise<PortfolioProjectResult> {
  const updateData: Partial<{
    title: string
    description: string | null
    skills: string[]
    updated_at: Date
  }> = { updated_at: new Date() }

  if (updates.title !== undefined) updateData.title = updates.title
  if (updates.description !== undefined) updateData.description = updates.description
  if (updates.skills !== undefined) updateData.skills = updates.skills

  const rows = await db
    .update(portfolioProjects)
    .set(updateData)
    .where(eq(portfolioProjects.id, projectId))
    .returning()
  return rows[0] as PortfolioProjectResult
}

/**
 * Delete a portfolio project by id.
 * CASCADE constraint will automatically delete all associated attachments.
 */
export async function deletePortfolioProject(
  db: Database,
  { projectId }: DeletePortfolioProjectInput
): Promise<void> {
  await db
    .delete(portfolioProjects)
    .where(eq(portfolioProjects.id, projectId))
}

/**
 * Insert a new portfolio attachment record.
 * Returns the created row.
 */
export async function insertPortfolioAttachment(
  db: Database,
  { projectId, attachmentType, storagePath, url, fileName, fileSize, mimeType }: InsertPortfolioAttachmentInput
): Promise<PortfolioAttachmentResult> {
  const rows = await db
    .insert(portfolioAttachments)
    .values({
      project_id: projectId,
      attachment_type: attachmentType,
      storage_path: storagePath ?? null,
      url: url ?? null,
      file_name: fileName ?? null,
      file_size: fileSize ?? null,
      mime_type: mimeType ?? null,
    })
    .returning()
  return rows[0] as PortfolioAttachmentResult
}

/**
 * Delete portfolio attachments by their ids, scoped to a specific project.
 * Scoping to project_id prevents cross-project deletions.
 */
export async function deletePortfolioAttachments(
  db: Database,
  { attachmentIds, projectId }: DeletePortfolioAttachmentsInput
): Promise<void> {
  if (attachmentIds.length === 0) return
  await db
    .delete(portfolioAttachments)
    .where(
      and(
        inArray(portfolioAttachments.id, attachmentIds),
        eq(portfolioAttachments.project_id, projectId)
      )
    )
}

/**
 * Fetch attachments for a project.
 * Set excludeLinks=true to only return image/pdf attachments (for storage cleanup operations).
 */
export async function getPortfolioAttachments(
  db: Database,
  { projectId, excludeLinks }: GetPortfolioAttachmentsInput
): Promise<PortfolioAttachmentResult[]> {
  const conditions = [eq(portfolioAttachments.project_id, projectId)]

  if (excludeLinks) {
    conditions.push(ne(portfolioAttachments.attachment_type, 'link'))
    conditions.push(isNotNull(portfolioAttachments.storage_path))
  }

  const rows = await db
    .select()
    .from(portfolioAttachments)
    .where(and(...conditions))
  return rows as PortfolioAttachmentResult[]
}

/**
 * Fetch a single portfolio project with all its attachments.
 * Returns null if the project does not exist.
 */
export async function getPortfolioProjectWithAttachments(
  db: Database,
  { projectId }: GetPortfolioProjectWithAttachmentsInput
): Promise<PortfolioProjectWithAttachments | null> {
  const row = await db.query.portfolioProjects.findFirst({
    with: { portfolioAttachments: true },
    where: eq(portfolioProjects.id, projectId),
  })
  return (row as unknown as PortfolioProjectWithAttachments) ?? null
}
