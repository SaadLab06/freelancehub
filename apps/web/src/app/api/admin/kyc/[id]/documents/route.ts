import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getCurrentUser } from '@/lib/auth/session'
import { db, getUserRole, getKycDocuments } from '@freelancehub/database'
import type { KycDocumentResult } from '@freelancehub/database'

export type KycDocumentWithSignedUrl = KycDocumentResult & {
  signed_url: string
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (userRole?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const documents = await getKycDocuments(db, { submissionId: id })

  // Supabase Storage signed URLs — will be migrated to S3 presigned URLs in Phase 11
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // Generate signed URLs (1 hour expiry) for each document
  const documentsWithUrls: KycDocumentWithSignedUrl[] = await Promise.all(
    documents.map(async (doc) => {
      const { data: signedData, error: signedError } = await adminClient.storage
        .from('kyc-documents')
        .createSignedUrl(doc.storage_path, 3600)

      return {
        ...doc,
        signed_url: signedError ? '' : (signedData?.signedUrl || ''),
      }
    })
  )

  return NextResponse.json({ documents: documentsWithUrls })
}
