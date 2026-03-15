import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { db, getUserRole, getKycSubmission, getKycDocuments } from '@freelancehub/database'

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

  return NextResponse.json({
    submission,
    documents,
  })
}
