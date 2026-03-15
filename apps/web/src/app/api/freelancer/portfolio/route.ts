import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { FreelancerProfile, PortfolioProject, PortfolioAttachment } from '@freelancehub/database'

// GET /api/freelancer/portfolio — list freelancer's portfolio projects with attachments
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id'> | null, error: unknown }

  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  // Fetch projects with their attachments
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectQuery = supabase.from('portfolio_projects') as any
  const { data: projects, error } = await projectQuery
    .select('*, portfolio_attachments(*)')
    .eq('freelancer_id', user.id)
    .order('sort_order', { ascending: true }) as {
      data: (PortfolioProject & { portfolio_attachments: PortfolioAttachment[] })[] | null
      error: { message: string } | null
    }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ projects: projects ?? [] })
}

// POST /api/freelancer/portfolio — create a portfolio project
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role and get profile id
  const { data: profile } = await supabase
    .from('freelancer_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single() as { data: Pick<FreelancerProfile, 'id'> | null, error: unknown }

  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  const body = await request.json()
  const { title, description, skills } = body as {
    title: string
    description?: string
    skills?: string[]
  }

  // Validate title
  if (!title?.trim()) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 })
  }
  if (title.trim().length < 3 || title.trim().length > 100) {
    return NextResponse.json({ error: 'title must be between 3 and 100 characters' }, { status: 400 })
  }

  // Check project count limit (max 20)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const countQuery = supabase.from('portfolio_projects') as any
  const { count, error: countError } = await countQuery
    .select('id', { count: 'exact', head: true })
    .eq('freelancer_id', user.id) as { count: number | null, error: { message: string } | null }

  if (countError) return NextResponse.json({ error: countError.message }, { status: 500 })
  if ((count ?? 0) >= 20) {
    return NextResponse.json({ error: 'Maximum 20 portfolio projects allowed' }, { status: 400 })
  }

  // Insert new project
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const insertQuery = supabase.from('portfolio_projects') as any
  const { data: project, error: insertError } = await insertQuery
    .insert({
      freelancer_id: user.id,
      title: title.trim(),
      description: description?.trim() || null,
      skills: skills ?? [],
      sort_order: count ?? 0,
    })
    .select()
    .single() as { data: PortfolioProject | null, error: { message: string } | null }

  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })
  return NextResponse.json({ project }, { status: 201 })
}
