import { NextResponse } from 'next/server'
import { db, getBookmarkedJobs } from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const jobs = await getBookmarkedJobs(db, { freelancerId: user.id })

  return NextResponse.json({ jobs })
}
