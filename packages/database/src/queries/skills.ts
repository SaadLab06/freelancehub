import { ilike, asc } from 'drizzle-orm'
import type { Database } from '../db'
import { skills } from '../schema'

// ─── Input types ──────────────────────────────────────────────────────────────

export interface SearchSkillsInput {
  query?: string
}

// ─── Return types ─────────────────────────────────────────────────────────────

export interface SkillResult {
  id: string
  name: string
  category: string | null
}

// ─── Query functions ──────────────────────────────────────────────────────────

/**
 * Search skills by name (case-insensitive, prefix/contains).
 * Only applies the ILIKE filter when query is at least 2 characters.
 * Returns up to 20 results ordered by name.
 */
export async function searchSkills(
  db: Database,
  { query = '' }: SearchSkillsInput
): Promise<SkillResult[]> {
  const builder = db
    .select({ id: skills.id, name: skills.name, category: skills.category })
    .from(skills)
    .orderBy(asc(skills.name))
    .limit(20)

  if (query.length >= 2) {
    return builder.where(ilike(skills.name, `%${query}%`)) as Promise<SkillResult[]>
  }

  return builder as Promise<SkillResult[]>
}
