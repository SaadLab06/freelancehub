import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { KycDocument, KycSubmission } from '@freelancehub/database'

const REQUIRED_DOCUMENT_TYPES = ['national_id_front', 'national_id_back', 'selfie']

export async function POST() {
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
    return NextResponse.json({ error: 'Only freelancers can submit KYC' }, { status: 403 })
  }

  // Get submission
  const { data: submission } = await supabase
    .from('kyc_submissions')
    .select('*')
    .eq('freelancer_id', user.id)
    .single() as { data: KycSubmission | null, error: unknown }

  if (!submission) {
    return NextResponse.json({ error: 'No KYC submission found. Please upload documents first.' }, { status: 400 })
  }

  if (submission.status !== 'draft' && submission.status !== 'more_info_requested') {
    return NextResponse.json({ error: `Cannot submit — current status is '${submission.status}'` }, { status: 400 })
  }

  // Get documents
  const { data: documents } = await supabase
    .from('kyc_documents')
    .select('*')
    .eq('submission_id', submission.id) as { data: KycDocument[] | null, error: unknown }

  const uploadedTypes = (documents || []).map(d => d.document_type as string)
  const missing = REQUIRED_DOCUMENT_TYPES.filter(t => !uploadedTypes.includes(t))

  if (missing.length > 0) {
    return NextResponse.json(
      { error: 'All 3 documents must be uploaded before submitting', missing },
      { status: 400 }
    )
  }

  // For resubmissions: ensure all previously flagged documents have been re-uploaded (is_flagged reset)
  if (submission.status === 'more_info_requested') {
    const stillFlagged = (documents || []).filter(d => d.is_flagged)
    if (stillFlagged.length > 0) {
      return NextResponse.json(
        {
          error: 'Please re-upload all flagged documents before submitting',
          flagged: stillFlagged.map(d => d.document_type),
        },
        { status: 400 }
      )
    }
  }

  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const { data: updatedSubmission, error: updateError } = await adminClient
    .from('kyc_submissions')
    .update({ status: 'pending_review', submitted_at: new Date().toISOString() })
    .eq('id', submission.id)
    .select()
    .single() as { data: KycSubmission | null, error: unknown }

  if (updateError || !updatedSubmission) {
    return NextResponse.json({ error: 'Failed to submit KYC' }, { status: 500 })
  }

  return NextResponse.json({ success: true, submission: updatedSubmission })
}

export async function GET() {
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
    return NextResponse.json({ error: 'Only freelancers can access KYC status' }, { status: 403 })
  }

  const { data: submission } = await supabase
    .from('kyc_submissions')
    .select('*')
    .eq('freelancer_id', user.id)
    .single() as { data: KycSubmission | null, error: unknown }

  if (!submission) {
    return NextResponse.json({ submission: null, documents: [] })
  }

  const { data: documents } = await supabase
    .from('kyc_documents')
    .select('*')
    .eq('submission_id', submission.id) as { data: KycDocument[] | null, error: unknown }

  return NextResponse.json({ submission, documents: documents || [] })
}
