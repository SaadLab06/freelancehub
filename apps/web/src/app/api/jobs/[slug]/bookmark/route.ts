import { NextResponse } from 'next/server'
import { db, toggleBookmark } from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await toggleBookmark(db, { freelancerId: user.id, jobSlug: slug })

  if (result === null) {
    return NextResponse.json({ error: 'Job not found or freelancer profile not found' }, { status: 404 })
  }

  return NextResponse.json(result)
}
