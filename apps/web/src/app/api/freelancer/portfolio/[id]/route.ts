import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { FreelancerProfile, PortfolioProject, PortfolioAttachment } from '@freelancehub/database'

interface RouteParams {
  params: Promise<{ id: string }>
}

// PUT /api/freelancer/portfolio/[id] — update a portfolio project
export async function PUT(request: Request, { params }: RouteParams) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id'> | null, error: unknown }

  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  // Verify ownership of the project
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const existingQuery = supabase.from('portfolio_projects') as any
  const { data: existingProject, error: fetchError } = await existingQuery
    .select('id, freelancer_id')
    .eq('id', id)
    .single() as { data: Pick<PortfolioProject, 'id' | 'freelancer_id'> | null, error: { message: string } | null }

  if (fetchError || !existingProject) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }
  if (existingProject.freelancer_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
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
  const updateData: Record<string, unknown> = {}
  if (title !== undefined) updateData.title = title.trim()
  if (description !== undefined) updateData.description = description?.trim() || null
  if (skills !== undefined) updateData.skills = skills

  let updatedProject: PortfolioProject | null = null

  if (Object.keys(updateData).length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateQuery = supabase.from('portfolio_projects') as any
    const { data: project, error: updateError } = await updateQuery
      .update(updateData)
      .eq('id', id)
      .select()
      .single() as { data: PortfolioProject | null, error: { message: string } | null }

    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })
    updatedProject = project
  }

  // Add link attachments inline
  if (attachments_to_add && attachments_to_add.length > 0) {
    for (const attachment of attachments_to_add) {
      if (attachment.type === 'link') {
        if (!attachment.url?.trim()) {
          return NextResponse.json({ error: 'Link URL is required' }, { status: 400 })
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const attachInsertQuery = supabase.from('portfolio_attachments') as any
        const { error: attachError } = await attachInsertQuery
          .insert({
            project_id: id,
            attachment_type: 'link',
            url: attachment.url.trim(),
            file_name: attachment.title?.trim() || null,
          }) as { error: { message: string } | null }

        if (attachError) return NextResponse.json({ error: attachError.message }, { status: 500 })
      }
    }
  }

  // Remove attachments
  if (attachments_to_remove && attachments_to_remove.length > 0) {
    // Fetch to get storage paths before deletion
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fetchAttachQuery = supabase.from('portfolio_attachments') as any
    const { data: toRemove } = await fetchAttachQuery
      .select('id, storage_path, attachment_type')
      .in('id', attachments_to_remove)
      .eq('project_id', id) as { data: Pick<PortfolioAttachment, 'id' | 'storage_path' | 'attachment_type'>[] | null, error: unknown }

    if (toRemove && toRemove.length > 0) {
      // Delete files from storage for image/pdf attachments
      const storagePaths = toRemove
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const deleteAttachQuery = supabase.from('portfolio_attachments') as any
      await deleteAttachQuery
        .delete()
        .in('id', attachments_to_remove)
        .eq('project_id', id)
    }
  }

  // Fetch the final project state with attachments
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalQuery = supabase.from('portfolio_projects') as any
  const { data: finalProject, error: finalError } = await finalQuery
    .select('*, portfolio_attachments(*)')
    .eq('id', id)
    .single() as {
      data: (PortfolioProject & { portfolio_attachments: PortfolioAttachment[] }) | null
      error: { message: string } | null
    }

  if (finalError) return NextResponse.json({ error: finalError.message }, { status: 500 })
  return NextResponse.json({ project: finalProject ?? updatedProject })
}

// DELETE /api/freelancer/portfolio/[id] — delete a portfolio project
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer profile
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id'> | null, error: unknown }

  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  // Verify ownership
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const existingQuery = supabase.from('portfolio_projects') as any
  const { data: existingProject, error: fetchError } = await existingQuery
    .select('id, freelancer_id')
    .eq('id', id)
    .single() as { data: Pick<PortfolioProject, 'id' | 'freelancer_id'> | null, error: { message: string } | null }

  if (fetchError || !existingProject) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }
  if (existingProject.freelancer_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Fetch all file attachments (image/pdf) to delete from storage
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const attachQuery = supabase.from('portfolio_attachments') as any
  const { data: fileAttachments } = await attachQuery
    .select('storage_path')
    .eq('project_id', id)
    .neq('attachment_type', 'link')
    .not('storage_path', 'is', null) as { data: Pick<PortfolioAttachment, 'storage_path'>[] | null, error: unknown }

  if (fileAttachments && fileAttachments.length > 0) {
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const deleteQuery = supabase.from('portfolio_projects') as any
  const { error: deleteError } = await deleteQuery
    .delete()
    .eq('id', id) as { error: { message: string } | null }

  if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
