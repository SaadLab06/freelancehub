import { NextResponse } from 'next/server'
import { db, getJobBySlug } from '@freelancehub/database'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  const job = await getJobBySlug(db, { slug })

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  return NextResponse.json({ job })
}
