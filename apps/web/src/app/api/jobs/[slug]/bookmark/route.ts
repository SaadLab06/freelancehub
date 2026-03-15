import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, JobListing, JobBookmark } from '@freelancehub/database'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profileQuery = supabase.from('freelancer_profiles') as any
  const { data: profile } = await profileQuery
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id'> | null }

  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 403 })

  // Look up job by slug
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jobQuery = supabase.from('job_listings') as any
  const { data: job } = await jobQuery
    .select('id')
    .eq('slug', slug)
    .eq('status', 'published')
    .single() as { data: Pick<JobListing, 'id'> | null }

  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  // Check if bookmark already exists
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bookmarkQuery = supabase.from('job_bookmarks') as any
  const { data: existing } = await bookmarkQuery
    .select('id')
    .eq('freelancer_id', profile.id)
    .eq('job_id', job.id)
    .single() as { data: Pick<JobBookmark, 'id'> | null }

  if (existing) {
    // Unbookmark
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const deleteQuery = supabase.from('job_bookmarks') as any
    const { error } = await deleteQuery
      .delete()
      .eq('id', existing.id) as { error: { message: string } | null }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ bookmarked: false })
  } else {
    // Bookmark
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const insertQuery = supabase.from('job_bookmarks') as any
    const { error } = await insertQuery
      .insert({ freelancer_id: profile.id, job_id: job.id }) as { error: { message: string } | null }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ bookmarked: true })
  }
}
