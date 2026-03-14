import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { KycDocument, KycSubmission } from '@freelancehub/database'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Check freelancer role
  const { data: userRecord } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: string } | null, error: unknown }

  if (!userRecord || userRecord.role !== 'freelancer') {
    return NextResponse.json({ error: 'Only freelancers can access KYC status' }, { status: 403 })
  }

  const { data: submission } = await supabase
    .from('kyc_submissions')
    .select('*')
    .eq('freelancer_id', user.id)
    .single() as { data: KycSubmission | null, error: unknown }

  if (!submission) {
    return NextResponse.json({ submission: null, documents: [] })
  }

  const { data: documents } = await supabase
    .from('kyc_documents')
    .select('*')
    .eq('submission_id', submission.id) as { data: KycDocument[] | null, error: unknown }

  return NextResponse.json({
    submission,
    documents: documents || [],
  })
}
