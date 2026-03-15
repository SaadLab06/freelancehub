import { eq } from 'drizzle-orm'
import type { Database } from '../db'
import { users } from '../schema'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface GetUserByIdInput {
  id: string
}

export interface GetUserRoleInput {
  id: string
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface UserResult {
  id: string
  email: string
  role: 'company' | 'freelancer' | 'admin'
  email_verified: boolean | null
  created_at: Date | null
  updated_at: Date | null
}

export interface UserRoleResult {
  id: string
  role: 'company' | 'freelancer' | 'admin'
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Fetch a single user by their primary key.
 * Returns null if the user does not exist.
 */
export async function getUserById(
  db: Database,
  { id }: GetUserByIdInput
): Promise<UserResult | null> {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1)
  return (rows[0] as UserResult) ?? null
}

/**
 * Fetch only the id and role for a user.
 * Lightweight alternative to getUserById when only the role is needed.
 * Returns null if the user does not exist.
 */
export async function getUserRole(
  db: Database,
  { id }: GetUserRoleInput
): Promise<UserRoleResult | null> {
  const rows = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, id))
    .limit(1)
  return (rows[0] as UserRoleResult) ?? null
}
