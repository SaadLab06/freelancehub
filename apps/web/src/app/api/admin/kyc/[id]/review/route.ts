import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { sendKycStatusEmail, buildKycEmailHtml } from '@/lib/email'
import {
  db,
  getUserRole,
  updateKycSubmissionStatus,
  flagKycDocuments,
  getFreelancerInfoForKyc,
  insertNotification,
} from '@freelancehub/database'
import type { KycAdminChecklistItem } from '@freelancehub/database'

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

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (userRole?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json() as ReviewBody
  const { action, notes, checklist, flagged_documents } = body

  if (!['approve', 'reject', 'request_more_info'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  if (action === 'approve') {
    const submission = await updateKycSubmissionStatus(db, {
      submissionId: id,
      status: 'approved',
      reviewedBy: user.id,
      adminNotes: notes ?? null,
    })

    if (!submission) return NextResponse.json({ error: 'Failed to update submission' }, { status: 500 })

    // Notify freelancer — in-app + email
    const freelancerInfo = await getFreelancerInfoForKyc(db, { submissionId: id })
    if (freelancerInfo) {
      const title = 'KYC Approved'
      const message = 'Your identity has been verified. You can now apply to jobs.'
      await insertNotification(db, { userId: freelancerInfo.userId, type: 'kyc_approved', title, message })
      await sendKycStatusEmail(
        freelancerInfo.email,
        title,
        buildKycEmailHtml(title, message)
      )
    }

    return NextResponse.json({ success: true, submission })
  }

  if (action === 'reject') {
    const submission = await updateKycSubmissionStatus(db, {
      submissionId: id,
      status: 'rejected',
      reviewedBy: user.id,
      adminNotes: notes ?? null,
    })

    if (!submission) return NextResponse.json({ error: 'Failed to update submission' }, { status: 500 })

    // Notify freelancer — in-app + email
    const freelancerInfo = await getFreelancerInfoForKyc(db, { submissionId: id })
    if (freelancerInfo) {
      const title = 'KYC Rejected'
      const rejectionReason = notes ? `Reason: ${notes}` : 'No specific reason provided.'
      const message = `Your KYC submission was rejected. ${rejectionReason}`
      await insertNotification(db, { userId: freelancerInfo.userId, type: 'kyc_rejected', title, message })
      await sendKycStatusEmail(
        freelancerInfo.email,
        title,
        buildKycEmailHtml(title, message)
      )
    }

    return NextResponse.json({ success: true, submission })
  }

  if (action === 'request_more_info') {
    const submission = await updateKycSubmissionStatus(db, {
      submissionId: id,
      status: 'more_info_requested',
      reviewedBy: user.id,
      adminNotes: notes ?? null,
      adminChecklist: checklist ?? [],
    })

    if (!submission) return NextResponse.json({ error: 'Failed to update submission' }, { status: 500 })

    // Flag specific documents
    if (flagged_documents && flagged_documents.length > 0) {
      await flagKycDocuments(db, { submissionId: id, flaggedDocuments: flagged_documents })
    }

    // Notify freelancer — in-app + email
    const freelancerInfo = await getFreelancerInfoForKyc(db, { submissionId: id })
    if (freelancerInfo) {
      const title = 'Additional Information Required'
      const message = 'We need additional information for your verification. Please check the flagged items and resubmit.'
      await insertNotification(db, { userId: freelancerInfo.userId, type: 'kyc_more_info', title, message })
      await sendKycStatusEmail(
        freelancerInfo.email,
        title,
        buildKycEmailHtml(title, message)
      )
    }

    return NextResponse.json({ success: true, submission })
  }

  return NextResponse.json({ error: 'Unhandled action' }, { status: 400 })
}
