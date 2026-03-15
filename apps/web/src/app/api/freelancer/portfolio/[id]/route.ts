import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { db } from '@freelancehub/database'
import {
  getFreelancerByUserId,
  getPortfolioProjectOwned,
  updatePortfolioProject,
  deletePortfolioProject,
  insertPortfolioAttachment,
  deletePortfolioAttachments,
  getPortfolioAttachments,
  getPortfolioProjectWithAttachments,
} from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'

interface RouteParams {
  params: Promise<{ id: string }>
}

// PUT /api/freelancer/portfolio/[id] — update a portfolio project
export async function PUT(request: Request, { params }: RouteParams) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  const profile = await getFreelancerByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  // Verify ownership of the project
  const existingProject = await getPortfolioProjectOwned(db, { projectId: id, userId: user.id })
  if (!existingProject) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }

  const body = await request.json()
  const { title, description, skills, attachments_to_add, attachments_to_remove } = body as {
    title?: string
    description?: string
    skills?: string[]
    attachments_to_add?: { type: 'link'; url: string; title: string }[]
    attachments_to_remove?: string[]
  }

  // Validate title if provided
  if (title !== undefined) {
    if (!title.trim()) {
      return NextResponse.json({ error: 'title cannot be empty' }, { status: 400 })
    }
    if (title.trim().length < 3 || title.trim().length > 100) {
      return NextResponse.json({ error: 'title must be between 3 and 100 characters' }, { status: 400 })
    }
  }

  // Update project fields
  const updates: { title?: string; description?: string | null; skills?: string[] } = {}
  if (title !== undefined) updates.title = title.trim()
  if (description !== undefined) updates.description = description?.trim() || null
  if (skills !== undefined) updates.skills = skills

  if (Object.keys(updates).length > 0) {
    await updatePortfolioProject(db, { projectId: id, updates })
  }

  // Add link attachments inline
  if (attachments_to_add && attachments_to_add.length > 0) {
    for (const attachment of attachments_to_add) {
      if (attachment.type === 'link') {
        if (!attachment.url?.trim()) {
          return NextResponse.json({ error: 'Link URL is required' }, { status: 400 })
        }
        await insertPortfolioAttachment(db, {
          projectId: id,
          attachmentType: 'link',
          url: attachment.url.trim(),
          fileName: attachment.title?.trim() || null,
        })
      }
    }
  }

  // Remove attachments
  if (attachments_to_remove && attachments_to_remove.length > 0) {
    // Fetch storage paths before deletion
    const toRemove = await getPortfolioAttachments(db, { projectId: id })
    const filtered = toRemove.filter(a => attachments_to_remove.includes(a.id))

    if (filtered.length > 0) {
      // Delete files from Supabase Storage for image/pdf attachments
      // Supabase Storage — will be migrated to S3 in Phase 11
      const storagePaths = filtered
        .filter(a => a.attachment_type !== 'link' && a.storage_path)
        .map(a => a.storage_path as string)

      if (storagePaths.length > 0) {
        const adminClient = createAdminClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
          { auth: { autoRefreshToken: false, persistSession: false } }
        )
        await adminClient.storage.from('portfolio').remove(storagePaths)
      }

      // Delete attachment records
      await deletePortfolioAttachments(db, {
        attachmentIds: attachments_to_remove,
        projectId: id,
      })
    }
  }

  // Fetch the final project state with attachments
  const finalProject = await getPortfolioProjectWithAttachments(db, { projectId: id })
  if (!finalProject) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  return NextResponse.json({ project: finalProject })
}

// DELETE /api/freelancer/portfolio/[id] — delete a portfolio project
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer profile
  const profile = await getFreelancerByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  // Verify ownership
  const existingProject = await getPortfolioProjectOwned(db, { projectId: id, userId: user.id })
  if (!existingProject) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }

  // Fetch all file attachments (image/pdf) to delete from storage
  const fileAttachments = await getPortfolioAttachments(db, { projectId: id, excludeLinks: true })

  if (fileAttachments.length > 0) {
    // Supabase Storage — will be migrated to S3 in Phase 11
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )
    const storagePaths = fileAttachments
      .map(a => a.storage_path)
      .filter(Boolean) as string[]
    await adminClient.storage.from('portfolio').remove(storagePaths)
  }

  // Delete the project — CASCADE will remove attachments automatically
  await deletePortfolioProject(db, { projectId: id })
  return NextResponse.json({ success: true })
}
