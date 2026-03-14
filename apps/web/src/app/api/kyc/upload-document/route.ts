import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { KycDocument, KycDocumentType, KycSubmission } from '@freelancehub/database'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_SIZE = 10 * 1024 * 1024 // 10MB
const VALID_DOCUMENT_TYPES: KycDocumentType[] = ['national_id_front', 'national_id_back', 'selfie']

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Check freelancer role
  const { data: userRecord } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: string } | null, error: unknown }

  if (!userRecord || userRecord.role !== 'freelancer') {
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

  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // Upsert kyc_submission — get existing or create draft
  const { data: existingSubmission } = await supabase
    .from('kyc_submissions')
    .select('id, status')
    .eq('freelancer_id', user.id)
    .single() as { data: Pick<KycSubmission, 'id' | 'status'> | null, error: unknown }

  let submissionId: string

  if (existingSubmission) {
    submissionId = existingSubmission.id
  } else {
    const { data: newSubmission, error: createError } = await adminClient
      .from('kyc_submissions')
      .insert({ freelancer_id: user.id, status: 'draft' })
      .select('id')
      .single() as { data: { id: string } | null, error: unknown }

    if (createError || !newSubmission) {
      return NextResponse.json({ error: 'Failed to create KYC submission' }, { status: 500 })
    }
    submissionId = newSubmission.id
  }

  // Upload file to private kyc-documents bucket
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

  // Upsert kyc_documents record (ON CONFLICT submission_id + document_type)
  const { data: document, error: docError } = await adminClient
    .from('kyc_documents')
    .upsert(
      {
        submission_id: submissionId,
        document_type: documentType as KycDocumentType,
        storage_path: storagePath,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        is_flagged: false,
        flag_reason: null,
      },
      { onConflict: 'submission_id,document_type' }
    )
    .select()
    .single() as { data: KycDocument | null, error: unknown }

  if (docError || !document) {
    return NextResponse.json({ error: 'Failed to save document record' }, { status: 500 })
  }

  return NextResponse.json({ success: true, document })
}
