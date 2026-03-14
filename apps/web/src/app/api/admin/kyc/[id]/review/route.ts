import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { sendKycStatusEmail, buildKycEmailHtml } from '@/lib/email'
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  ) as { from: (table: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

  const now = new Date().toISOString()

  // Helper: fetch freelancer email for notifications
  async function getFreelancerInfo(submissionId: string): Promise<{ userId: string; email: string } | null> {
    const { data: submission } = await adminClient
      .from('kyc_submissions')
      .select('freelancer_id')
      .eq('id', submissionId)
      .single() as { data: { freelancer_id: string } | null, error: unknown }

    if (!submission) return null

    const { data: userRow } = await adminClient
      .from('users')
      .select('id, email')
      .eq('id', submission.freelancer_id)
      .single() as { data: { id: string; email: string } | null, error: unknown }

    if (!userRow) return null
    return { userId: userRow.id, email: userRow.email }
  }

  // Helper: insert in-app notification
  async function insertNotification(
    userId: string,
    type: 'kyc_approved' | 'kyc_rejected' | 'kyc_more_info',
    title: string,
    message: string
  ): Promise<void> {
    await adminClient
      .from('kyc_notifications')
      .insert({ user_id: userId, type, title, message, is_read: false })
  }

  if (action === 'approve') {
    const { data, error } = await adminClient
      .from('kyc_submissions')
      .update({
        status: 'approved',
        reviewed_at: now,
        reviewed_by: user.id,
        admin_notes: notes ?? null,
      })
      .eq('id', id)
      .select()
      .single() as { data: KycSubmission | null, error: { message: string } | null }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Notify freelancer — in-app + email
    const freelancerInfo = await getFreelancerInfo(id)
    if (freelancerInfo) {
      const title = 'KYC Approved'
      const message = 'Your identity has been verified. You can now apply to jobs.'
      await insertNotification(freelancerInfo.userId, 'kyc_approved', title, message)
      await sendKycStatusEmail(
        freelancerInfo.email,
        title,
        buildKycEmailHtml(title, message)
      )
    }

    return NextResponse.json({ success: true, submission: data })
  }

  if (action === 'reject') {
    const { data, error } = await adminClient
      .from('kyc_submissions')
      .update({
        status: 'rejected',
        reviewed_at: now,
        reviewed_by: user.id,
        admin_notes: notes ?? null,
      })
      .eq('id', id)
      .select()
      .single() as { data: KycSubmission | null, error: { message: string } | null }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Notify freelancer — in-app + email
    const freelancerInfo = await getFreelancerInfo(id)
    if (freelancerInfo) {
      const title = 'KYC Rejected'
      const rejectionReason = notes ? `Reason: ${notes}` : 'No specific reason provided.'
      const message = `Your KYC submission was rejected. ${rejectionReason}`
      await insertNotification(freelancerInfo.userId, 'kyc_rejected', title, message)
      await sendKycStatusEmail(
        freelancerInfo.email,
        title,
        buildKycEmailHtml(title, message)
      )
    }

    return NextResponse.json({ success: true, submission: data })
  }

  if (action === 'request_more_info') {
    const { data, error } = await adminClient
      .from('kyc_submissions')
      .update({
        status: 'more_info_requested',
        reviewed_at: now,
        reviewed_by: user.id,
        admin_notes: notes ?? null,
        admin_checklist: checklist ?? [],
      })
      .eq('id', id)
      .select()
      .single() as { data: KycSubmission | null, error: { message: string } | null }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Flag specific documents
    if (flagged_documents && flagged_documents.length > 0) {
      for (const flagged of flagged_documents) {
        await adminClient
          .from('kyc_documents')
          .update({
            is_flagged: true,
            flag_reason: flagged.flag_reason,
          })
          .eq('submission_id', id)
          .eq('document_type', flagged.document_type)
      }
    }

    // Notify freelancer — in-app + email
    const freelancerInfo = await getFreelancerInfo(id)
    if (freelancerInfo) {
      const title = 'Additional Information Required'
      const message = 'We need additional information for your verification. Please check the flagged items and resubmit.'
      await insertNotification(freelancerInfo.userId, 'kyc_more_info', title, message)
      await sendKycStatusEmail(
        freelancerInfo.email,
        title,
        buildKycEmailHtml(title, message)
      )
    }

    return NextResponse.json({ success: true, submission: data })
  }

  return NextResponse.json({ error: 'Unhandled action' }, { status: 400 })
}
