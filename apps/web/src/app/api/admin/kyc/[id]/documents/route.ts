import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { Database, KycDocument } from '@freelancehub/database'

export type KycDocumentWithSignedUrl = KycDocument & {
  signed_url: string
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify admin role
  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: string } | null, error: unknown }

  if (userData?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const adminClient = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // Fetch all documents for the submission
  const { data: documents, error } = await adminClient
    .from('kyc_documents')
    .select('*')
    .eq('submission_id', id) as { data: KycDocument[] | null, error: { message: string } | null }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Generate signed URLs (1 hour expiry) for each document
  const documentsWithUrls: KycDocumentWithSignedUrl[] = await Promise.all(
    (documents || []).map(async (doc) => {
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
