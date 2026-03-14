import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { KycAdminChecklistItem, KycSubmission } from '@freelancehub/database'

type ReviewAction = 'approve' | 'reject' | 'request_more_info'

interface FlaggedDocument {
  document_type: string
  flag_reason: string
}

interface ReviewBody {
  action: ReviewAction
  notes?: string
  checklist?: KycAdminChecklistItem[]
  flagged_documents?: FlaggedDocument[]
}

export async function POST(
  request: Request,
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

  const body = await request.json() as ReviewBody
  const { action, notes, checklist, flagged_documents } = body

  if (!['approve', 'reject', 'request_more_info'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const now = new Date().toISOString()

  if (action === 'approve') {
    // Update submission to approved — DB trigger will auto-set is_kyc_verified=TRUE
    const { data, error } = await (adminClient
      .from('kyc_submissions')
      .update({
        status: 'approved' as string,
        reviewed_at: now,
        reviewed_by: user.id,
        admin_notes: notes || null,
      } as Record<string, unknown>)
      .eq('id', id)
      .select()
      .single() as unknown as Promise<{ data: KycSubmission | null, error: { message: string } | null }>)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, submission: data })
  }

  if (action === 'reject') {
    const { data, error } = await (adminClient
      .from('kyc_submissions')
      .update({
        status: 'rejected' as string,
        reviewed_at: now,
        reviewed_by: user.id,
        admin_notes: notes || null,
      } as Record<string, unknown>)
      .eq('id', id)
      .select()
      .single() as unknown as Promise<{ data: KycSubmission | null, error: { message: string } | null }>)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, submission: data })
  }

  if (action === 'request_more_info') {
    const { data, error } = await (adminClient
      .from('kyc_submissions')
      .update({
        status: 'more_info_requested' as string,
        reviewed_at: now,
        reviewed_by: user.id,
        admin_notes: notes || null,
        admin_checklist: checklist || [],
      } as Record<string, unknown>)
      .eq('id', id)
      .select()
      .single() as unknown as Promise<{ data: KycSubmission | null, error: { message: string } | null }>)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Flag specific documents
    if (flagged_documents && flagged_documents.length > 0) {
      for (const flagged of flagged_documents) {
        await (adminClient
          .from('kyc_documents')
          .update({
            is_flagged: true,
            flag_reason: flagged.flag_reason,
          } as Record<string, unknown>)
          .eq('submission_id', id)
          .eq('document_type', flagged.document_type) as unknown as Promise<unknown>)
      }
    }

    return NextResponse.json({ success: true, submission: data })
  }

  return NextResponse.json({ error: 'Unhandled action' }, { status: 400 })
}
