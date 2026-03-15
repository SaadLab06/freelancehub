import { NextResponse } from 'next/server'
import { db } from '@freelancehub/database'
import {
  getFreelancerByUserId,
  getPortfolioProjects,
  getPortfolioProjectCount,
  createPortfolioProject,
} from '@freelancehub/database'
import { getCurrentUser } from '@/lib/auth/session'

// GET /api/freelancer/portfolio — list freelancer's portfolio projects with attachments
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role
  const profile = await getFreelancerByUserId(db, { userId: user.id })
  if (!profile) return NextResponse.json({ error: 'Freelancer profile not found' }, { status: 404 })

  const projects = await getPortfolioProjects(db, { freelancerId: user.id })
  return NextResponse.json({ projects })
}

// POST /api/freelancer/portfolio — create a portfolio project
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify freelancer role and get profile
  const profile = await getFreelancerByUserId(db, { userId: user.id })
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
  const count = await getPortfolioProjectCount(db, { freelancerId: user.id })
  if (count >= 20) {
    return NextResponse.json({ error: 'Maximum 20 portfolio projects allowed' }, { status: 400 })
  }

  const project = await createPortfolioProject(db, {
    freelancerId: user.id,
    title: title.trim(),
    description: description?.trim() || null,
    skills: skills ?? [],
    sortOrder: count,
  })

  return NextResponse.json({ project }, { status: 201 })
}
