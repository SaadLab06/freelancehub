import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import {
  db,
  getUserRole,
  getKycSubmission,
  getKycDocuments,
  updateKycSubmissionStatus,
} from '@freelancehub/database'

const REQUIRED_DOCUMENT_TYPES = ['national_id_front', 'national_id_back', 'selfie']

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (!userRole || userRole.role !== 'freelancer') {
    return NextResponse.json({ error: 'Only freelancers can submit KYC' }, { status: 403 })
  }

  const submission = await getKycSubmission(db, { freelancerId: user.id })

  if (!submission) {
    return NextResponse.json({ error: 'No KYC submission found. Please upload documents first.' }, { status: 400 })
  }

  if (submission.status !== 'draft' && submission.status !== 'more_info_requested') {
    return NextResponse.json({ error: `Cannot submit — current status is '${submission.status}'` }, { status: 400 })
  }

  const documents = await getKycDocuments(db, { submissionId: submission.id })

  const uploadedTypes = documents.map(d => d.document_type as string)
  const missing = REQUIRED_DOCUMENT_TYPES.filter(t => !uploadedTypes.includes(t))

  if (missing.length > 0) {
    return NextResponse.json(
      { error: 'All 3 documents must be uploaded before submitting', missing },
      { status: 400 }
    )
  }

  // For resubmissions: ensure all previously flagged documents have been re-uploaded (is_flagged reset)
  if (submission.status === 'more_info_requested') {
    const stillFlagged = documents.filter(d => d.is_flagged)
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

  // Drizzle has full access — no admin client needed (no RLS)
  const updatedSubmission = await updateKycSubmissionStatus(db, {
    submissionId: submission.id,
    status: 'pending_review',
    submittedAt: new Date(),
  })

  if (!updatedSubmission) {
    return NextResponse.json({ error: 'Failed to submit KYC' }, { status: 500 })
  }

  return NextResponse.json({ success: true, submission: updatedSubmission })
}

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (!userRole || userRole.role !== 'freelancer') {
    return NextResponse.json({ error: 'Only freelancers can access KYC status' }, { status: 403 })
  }

  const submission = await getKycSubmission(db, { freelancerId: user.id })

  if (!submission) {
    return NextResponse.json({ submission: null, documents: [] })
  }

  const documents = await getKycDocuments(db, { submissionId: submission.id })

  return NextResponse.json({ submission, documents })
}
