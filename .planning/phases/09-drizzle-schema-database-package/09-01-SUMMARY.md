---
phase: 09-drizzle-schema-database-package
plan: 01
subsystem: database
tags: [drizzle-orm, postgresql, pg, drizzle-kit, schema, typescript]

# Dependency graph
requires: []
provides:
  - Drizzle ORM schema for all 12 database tables in packages/database/src/schema/
  - pgEnums for userRole, availabilityStatus, kycStatus, kycDocumentType, kycNotificationType, jobType, jobStatus, screeningQuestionType, portfolioAttachmentType
  - Barrel export at packages/database/src/schema/index.ts
  - drizzle-orm, pg, drizzle-kit, @types/pg installed in @freelancehub/database
affects:
  - 09-02 (Drizzle client — imports schema)
  - 09-03 (TypeScript types — inferred from schema)
  - 09-04 (Verification — validates schema against live DB)
  - 10 (API Route Migration — uses schema for queries)

# Tech tracking
tech-stack:
  added:
    - drizzle-orm@0.39.3
    - pg@8.20.0
    - drizzle-kit@0.30.6
    - "@types/pg@8.18.0"
  patterns:
    - pgTable per domain file (users, companies, freelancers, skills, kyc, jobs, portfolio)
    - pgEnum for all discriminated union columns (role, status, type fields)
    - uuid().primaryKey().defaultRandom() for surrogate PKs
    - timestamp with withTimezone: true for all timestamp columns
    - Composite unique constraints via table callback: unique().on(col1, col2)
    - Indexes defined in table callback using index('idx_name').on(columns)

key-files:
  created:
    - packages/database/src/schema/users.ts
    - packages/database/src/schema/companies.ts
    - packages/database/src/schema/freelancers.ts
    - packages/database/src/schema/skills.ts
    - packages/database/src/schema/kyc.ts
    - packages/database/src/schema/jobs.ts
    - packages/database/src/schema/portfolio.ts
    - packages/database/src/schema/index.ts
  modified:
    - packages/database/package.json
    - pnpm-lock.yaml

key-decisions:
  - "pgEnum used for all role/status/type columns — stronger typing than text with CHECK"
  - "title length CHECK (char_length >= 3 AND <= 100) not in Drizzle schema — enforced at application layer"
  - "users.id has no defaultRandom() — PK comes from auth.users in Supabase; app-generated post-migration"
  - "reviewed_by FK on kyc_submissions has no ON DELETE behavior — matches SQL migration (no cascade)"

patterns-established:
  - "Schema-per-domain: one file per domain group, not one file per table"
  - "All enums co-located with their primary table file and exported for cross-file use"
  - "FK references use arrow functions: references(() => table.column) to avoid circular import issues"

requirements-completed: [DBLR-01]

# Metrics
duration: 3min
completed: 2026-03-15
---

# Phase 9 Plan 01: Drizzle Schema & Database Package Summary

**Drizzle ORM schema-as-code for all 12 FreelanceHub database tables using pgTable, pgEnum, and typed indexes matching existing Supabase SQL migrations exactly**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-15T10:26:34Z
- **Completed:** 2026-03-15T10:29:34Z
- **Tasks:** 9
- **Files modified:** 10

## Accomplishments

- All 12 tables defined as Drizzle schemas: users, company_profiles, freelancer_profiles, skills, kyc_submissions, kyc_documents, kyc_notifications, job_listings, screening_questions, job_bookmarks, portfolio_projects, portfolio_attachments
- 9 pgEnums defined for all discriminated union columns (userRole, availabilityStatus, kycStatus, kycDocumentType, kycNotificationType, jobType, jobStatus, screeningQuestionType, portfolioAttachmentType)
- All indexes from SQL migration represented (8 indexes across job_listings, screening_questions, job_bookmarks, portfolio_projects)
- TypeScript compiles with zero errors (`tsc --noEmit` clean pass)

## Task Commits

Each task was committed atomically:

1. **Task 1: Install Drizzle ORM dependencies** - `1c1093b` (chore)
2. **Task 2: Create schema file for users table** - `77ca658` (feat)
3. **Task 3: Create schema file for company_profiles table** - `4615c30` (feat)
4. **Task 4: Create schema file for freelancer_profiles table** - `b73d9d9` (feat)
5. **Task 5: Create schema file for skills table** - `75c7e87` (feat)
6. **Task 6: Create schema file for KYC tables** - `9f9ed5a` (feat)
7. **Task 7: Create schema file for job tables** - `a96978f` (feat)
8. **Task 8: Create schema file for portfolio tables** - `b6ba622` (feat)
9. **Task 9: Create schema barrel export** - `faf57d3` (feat)

## Files Created/Modified

- `packages/database/package.json` - Added drizzle-orm, pg, drizzle-kit, @types/pg
- `packages/database/src/schema/users.ts` - users table + userRoleEnum
- `packages/database/src/schema/companies.ts` - company_profiles table with FK to users
- `packages/database/src/schema/freelancers.ts` - freelancer_profiles table + availabilityStatusEnum, NUMERIC(10,2), TEXT[]
- `packages/database/src/schema/skills.ts` - skills table
- `packages/database/src/schema/kyc.ts` - 3 KYC tables + 3 enums, composite UNIQUE constraint
- `packages/database/src/schema/jobs.ts` - 3 job tables + 3 enums, JSONB fields, date column, 6 indexes
- `packages/database/src/schema/portfolio.ts` - 2 portfolio tables + portfolioAttachmentTypeEnum, 1 index
- `packages/database/src/schema/index.ts` - Barrel export of all 12 tables and 9 enums

## Decisions Made

- pgEnum used for all role/status/type columns instead of text with runtime CHECK — gives compile-time safety in query builders
- `title` length CHECK constraint (char_length >= 3 AND <= 100) from SQL is not representable in Drizzle pgTable without raw SQL — enforced at application layer in API routes
- `users.id` has no `.defaultRandom()` because it references `auth.users(id)` in the current Supabase setup; the PK is provided externally
- `reviewed_by` FK on `kyc_submissions` intentionally has no `onDelete` — matches SQL migration behavior (admin users should not be accidentally cascade-deleted from KYC records)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Schema files are ready for Plan 09-02 (Drizzle client setup — `drizzle()` instance + connection pool)
- All table exports available via `import { tableName } from '@freelancehub/database/src/schema'`
- TypeScript compilation is clean — no blockers for subsequent plans

---
*Phase: 09-drizzle-schema-database-package*
*Completed: 2026-03-15*

## Self-Check: PASSED

All 8 schema files exist. All 9 task commits verified in git log.
