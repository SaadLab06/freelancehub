import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { Database, KycStatus, KycSubmission } from '@freelancehub/database'

export type KycSubmissionWithFreelancer = KycSubmission & {
  freelancer: {
    full_name: string
    avatar_url: string | null
    username: string
    email: string
  }
}

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') as KycStatus | null
  const sort = searchParams.get('sort') || 'oldest'
  const page = parseInt(searchParams.get('page') || '1', 10)
  const limit = parseInt(searchParams.get('limit') || '20', 10)
  const offset = (page - 1) * limit

  // Use admin client to bypass RLS for cross-user reads
  const adminClient = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  type FreelancerProfileRef = {
    full_name: string
    avatar_url: string | null
    username: string
    user_id: string
  }
  type RawSubmissionWithProfile = KycSubmission & { freelancer_profiles: FreelancerProfileRef | null }

  // Build query with join on freelancer_profiles and users
  // Use explicit cast — Supabase join type inference doesn't work with admin client
  const filterStatus: KycStatus = (status && ['pending_review', 'approved', 'rejected', 'more_info_requested'].includes(status))
    ? (status as KycStatus)
    : 'pending_review'

  const appliedStatus = status ? filterStatus : 'pending_review'
  const orderAsc = sort === 'oldest'

  const { data: rawSubmissions, error, count } = await adminClient
    .from('kyc_submissions')
    .select(`
      *,
      freelancer_profiles!kyc_submissions_freelancer_id_fkey (
        full_name,
        avatar_url,
        username,
        user_id
      )
    `, { count: 'exact' })
    .eq('status', appliedStatus)
    .order('submitted_at', { ascending: orderAsc })
    .range(offset, offset + limit - 1) as {
      data: RawSubmissionWithProfile[] | null
      error: { message: string } | null
      count: number | null
    }

  const submissions = rawSubmissions

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Fetch emails from users table for each submission
  const userIds = (submissions || [])
    .map(s => s.freelancer_profiles?.user_id)
    .filter(Boolean) as string[]

  const { data: usersData } = await adminClient
    .from('users')
    .select('id, email')
    .in('id', userIds || []) as { data: { id: string; email: string }[] | null, error: unknown }

  const emailMap = new Map(usersData?.map(u => [u.id, u.email]) || [])

  const result: KycSubmissionWithFreelancer[] = (submissions || []).map(s => {
    const fp = s.freelancer_profiles
    const { freelancer_profiles: _fp, ...submission } = s
    return {
      ...(submission as KycSubmission),
      freelancer: {
        full_name: fp?.full_name || '',
        avatar_url: fp?.avatar_url || null,
        username: fp?.username || '',
        email: emailMap.get(fp?.user_id || '') || '',
      },
    }
  })

  return NextResponse.json({
    submissions: result,
    total: count || 0,
    page,
  })
}
