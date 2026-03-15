import { createClient } from '@/lib/supabase/server'

export interface CurrentUser {
  id: string
  email?: string
}

/**
 * Extract the currently authenticated user from the Supabase session.
 * Returns the user object or null if not authenticated.
 *
 * This is a thin wrapper so route handlers don't repeat auth boilerplate.
 * Auth migration to Auth.js is deferred to Phase 12 — this helper keeps
 * that migration to a single file change.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null
  return { id: user.id, email: user.email }
}
