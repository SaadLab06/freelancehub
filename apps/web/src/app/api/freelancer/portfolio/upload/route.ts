import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { db } from '@freelancehub/database'
import {
  getFreelancerByUserId,
  getPortfolioProjectOwned,
  insertPortfolioAttachment,
} from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_PDF_TYPE = 'application/pdf'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5MB
const MAX_PDF_SIZE = 10 * 1024 * 1024 // 10MB

// POST /api/freelancer/portfolio/upload — upload file attachment to a portfolio project
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  const profile = await getFreelancerByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const projectId = formData.get('project_id') as string | null

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  if (!projectId) return NextResponse.json({ error: 'project_id is required' }, { status: 400 })

  // Validate file type
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type)
  const isPdf = file.type === ALLOWED_PDF_TYPE

  if (!isImage && !isPdf) {
    return NextResponse.json(
      { error: 'File must be JPEG, PNG, WebP image or PDF' },
      { status: 400 }
    )
  }

  // Validate file size
  const maxSize = isPdf ? MAX_PDF_SIZE : MAX_IMAGE_SIZE
  if (file.size > maxSize) {
    const limit = isPdf ? '10MB' : '5MB'
    return NextResponse.json(
      { error: `File must be smaller than ${limit}` },
      { status: 400 }
    )
  }

  // Verify ownership of the project
  const project = await getPortfolioProjectOwned(db, { projectId, userId: user.id })
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }

  // Use admin client for storage uploads (same pattern as avatar/logo uploads)
  // Supabase Storage — will be migrated to S3 in Phase 11
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // Build storage path: {user_id}/{project_id}/{filename}
  const timestamp = Date.now()
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const filePath = `${user.id}/${projectId}/${timestamp}-${sanitizedName}`

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await adminClient.storage
    .from('portfolio')
    .upload(filePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 })
  }

  const { data: { publicUrl } } = adminClient.storage
    .from('portfolio')
    .getPublicUrl(filePath)

  // Determine attachment_type from mime_type
  const attachmentType = isPdf ? 'pdf' : 'image'

  // Insert portfolio_attachments record
  const attachment = await insertPortfolioAttachment(db, {
    projectId,
    attachmentType,
    storagePath: filePath,
    url: publicUrl,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
  }).catch(async (err) => {
    // Clean up uploaded file if DB insert fails
    await adminClient.storage.from('portfolio').remove([filePath])
    throw err
  })

  return NextResponse.json({ attachment, publicUrl }, { status: 201 })
}
