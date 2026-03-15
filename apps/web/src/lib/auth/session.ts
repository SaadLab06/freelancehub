import { createClient } from '@/lib/supabase/server'

export interface CurrentUser {
  id: string
  email?: string
}

/**
 * Extract the currently authenticated user from the Supabase session.
 * Returns the user object or null if not authenticated.
 *
 * Supabase Auth is the permanent auth provider. This thin wrapper centralizes
 * auth access so route handlers don't repeat boilerplate.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null
  return { id: user.id, email: user.email }
}
