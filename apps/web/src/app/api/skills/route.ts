import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { db, searchSkills } from '@freelancehub/database'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q') ?? ''

  try {
    const skillsList = await searchSkills(db, { query })
    return NextResponse.json({ skills: skillsList })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
