import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { db, getUserRole, getKycQueue } from '@freelancehub/database'
import type { KycStatus, KycSubmissionWithFreelancer } from '@freelancehub/database'

export type { KycSubmissionWithFreelancer }

export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userRole = await getUserRole(db, { id: user.id })
  if (userRole?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') as KycStatus | null
  const sort = searchParams.get('sort') || 'oldest'
  const page = parseInt(searchParams.get('page') || '1', 10)
  const limit = parseInt(searchParams.get('limit') || '20', 10)

  const filterStatus: KycStatus = (status && ['pending_review', 'approved', 'rejected', 'more_info_requested'].includes(status))
    ? (status as KycStatus)
    : 'pending_review'

  const result = await getKycQueue(db, {
    status: filterStatus,
    sort,
    page,
    limit,
  })

  return NextResponse.json({
    submissions: result.data,
    total: result.total,
    page: result.page,
  })
}
