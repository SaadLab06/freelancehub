import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q') || ''

  const supabase = await createClient()
  let builder = supabase.from('skills').select('id, name, category').order('name')

  if (query.length >= 2) {
    builder = builder.ilike('name', `%${query}%`)
  }

  const { data, error } = await builder.limit(20)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ skills: data || [] })
}
