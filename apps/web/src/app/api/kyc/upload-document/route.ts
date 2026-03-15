import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getCurrentUser } from '@/lib/auth/session'
import {
  db,
  getUserRole,
  getKycSubmission,
  createKycSubmission,
  upsertKycDocument,
} from '@freelancehub/database'
import type { KycDocumentType } from '@freelancehub/database'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_SIZE = 10 * 1024 * 1024 // 10MB
const VALID_DOCUMENT_TYPES: KycDocumentType[] = ['national_id_front', 'national_id_back', 'selfie']

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (!userRole || userRole.role !== 'freelancer') {
    return NextResponse.json({ error: 'Only freelancers can upload KYC documents' }, { status: 403 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const documentType = formData.get('document_type') as string | null

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  if (!documentType || !VALID_DOCUMENT_TYPES.includes(documentType as KycDocumentType)) {
    return NextResponse.json({ error: 'Invalid document_type. Must be national_id_front, national_id_back, or selfie' }, { status: 400 })
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'File must be JPEG, PNG, WebP, or PDF' }, { status: 400 })
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File must be smaller than 10MB' }, { status: 400 })
  }

  // Upsert kyc_submission via Drizzle — get existing or create draft
  let submission = await getKycSubmission(db, { freelancerId: user.id })

  if (!submission) {
    submission = await createKycSubmission(db, { freelancerId: user.id })
    if (!submission) {
      return NextResponse.json({ error: 'Failed to create KYC submission' }, { status: 500 })
    }
  }

  const submissionId = submission.id

  // Supabase Storage — will be migrated to S3 in Phase 11
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const storagePath = `${user.id}/${documentType}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error: uploadError } = await adminClient.storage
    .from('kyc-documents')
    .upload(storagePath, arrayBuffer, {
      contentType: file.type,
      upsert: true,
    })

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 })
  }

  // Upsert kyc_documents record via Drizzle (ON CONFLICT submission_id + document_type)
  const document = await upsertKycDocument(db, {
    submissionId,
    documentType: documentType as KycDocumentType,
    storagePath,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
  })

  if (!document) {
    return NextResponse.json({ error: 'Failed to save document record' }, { status: 500 })
  }

  return NextResponse.json({ success: true, document })
}
