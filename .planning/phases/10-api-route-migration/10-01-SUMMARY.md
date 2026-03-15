---
phase: 10-api-route-migration
plan: "01"
subsystem: api
tags: [drizzle, postgres, nextjs, api-routes, query-functions]

# Dependency graph
requires:
  - phase: 09-drizzle-schema-database-package
    provides: Drizzle schema tables (users, companyProfiles, freelancerProfiles, skills, portfolioProjects), db client, Database type

provides:
  - getCurrentUser() auth helper wrapping supabase.auth.getUser() in apps/web/src/lib/auth/session.ts
  - getUserById, getUserRole query functions in packages/database/src/queries/users.ts
  - getCompanyByUserId, upsertCompanyProfile query functions in packages/database/src/queries/companies.ts
  - getFreelancerByUserId, upsertFreelancerProfile, searchFreelancers query functions in packages/database/src/queries/freelancers.ts
  - searchSkills query function in packages/database/src/queries/skills.ts
  - All query functions exported from @freelancehub/database barrel
  - 4 migrated API routes (company/profile, freelancer/profile, skills, freelancers/search) using Drizzle exclusively

affects: [10-02, 10-03, 10-04, 11-storage-migration, 12-auth-migration]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Query function signature: functionName(db: Database, params: TypedInput): Promise<Result>"
    - "Typed input objects (not positional args) for all query params"
    - "List queries return { data, total, hasMore } with page/limit pagination"
    - "Explicit return type interfaces instead of Drizzle inferred types"
    - "getCurrentUser() auth helper — single file to update when auth migrates in Phase 12"
    - "Drizzle insert().onConflictDoUpdate() for upsert patterns"
    - "Array containment via sql template literal for @> operator on skills arrays"

key-files:
  created:
    - apps/web/src/lib/auth/session.ts
    - packages/database/src/queries/users.ts
    - packages/database/src/queries/companies.ts
    - packages/database/src/queries/freelancers.ts
    - packages/database/src/queries/skills.ts
    - packages/database/src/queries/index.ts
  modified:
    - packages/database/src/index.ts
    - apps/web/src/app/api/company/profile/route.ts
    - apps/web/src/app/api/freelancer/profile/route.ts
    - apps/web/src/app/api/skills/route.ts
    - apps/web/src/app/api/freelancers/search/route.ts

key-decisions:
  - "Auth helper keeps Supabase auth dependency — auth migration deferred to Phase 12 by design"
  - "searchFreelancers uses sql template literal for @> array containment (Drizzle lacks arrayContains for text[])"
  - "Portfolio count fetched via separate count query grouped by freelancer_id (not subquery join)"
  - "Response JSON shapes preserved exactly — frontend code unaffected by migration"
  - "Slug and username generation logic moved into query functions (upsertCompanyProfile, upsertFreelancerProfile)"

patterns-established:
  - "Pattern: All query functions in packages/database/src/queries/ follow (db, params) signature"
  - "Pattern: Route handlers use getCurrentUser() not supabase.auth.getUser() directly"
  - "Pattern: Route handlers import db + query functions from @freelancehub/database"

requirements-completed: [DBLR-02, DBLR-03]

# Metrics
duration: 4min
completed: 2026-03-15
---

# Phase 10 Plan 01: API Route Migration (Profiles + Skills) Summary

**Drizzle query function infrastructure with typed inputs/pagination, getCurrentUser() auth helper, and 4 API routes migrated from Supabase .from() to Drizzle**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-15T14:24:54Z
- **Completed:** 2026-03-15T14:29:00Z
- **Tasks:** 2
- **Files modified:** 11

## Accomplishments

- Created query function infrastructure in packages/database/src/queries/ with typed input objects and pagination support
- Extracted getCurrentUser() auth helper so route handlers no longer repeat Supabase auth boilerplate
- Migrated 4 API routes (company/profile GET/PUT, freelancer/profile GET/PUT, skills GET, freelancers/search GET) to Drizzle — zero supabase.from() calls remain
- pnpm build passes with zero errors and zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Create auth helper and profile/skills query functions** - `c4350f9` (feat)
2. **Task 2: Migrate profile, skills, and freelancer search routes to Drizzle** - `0a2e0e4` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `apps/web/src/lib/auth/session.ts` - getCurrentUser() wrapping supabase.auth.getUser(), returns CurrentUser | null
- `packages/database/src/queries/users.ts` - getUserById, getUserRole
- `packages/database/src/queries/companies.ts` - getCompanyByUserId, upsertCompanyProfile (slug generation, is_profile_complete)
- `packages/database/src/queries/freelancers.ts` - getFreelancerByUserId, upsertFreelancerProfile, searchFreelancers (filters, sorting, pagination, portfolio counts)
- `packages/database/src/queries/skills.ts` - searchSkills (ILIKE filter when query >= 2 chars, limit 20)
- `packages/database/src/queries/index.ts` - barrel export for all query modules
- `packages/database/src/index.ts` - added export * from './queries'
- `apps/web/src/app/api/company/profile/route.ts` - migrated to Drizzle, removed as any casts and eslint-disable comments
- `apps/web/src/app/api/freelancer/profile/route.ts` - migrated to Drizzle, removed as any casts and eslint-disable comments
- `apps/web/src/app/api/skills/route.ts` - migrated to Drizzle, Supabase client removed entirely
- `apps/web/src/app/api/freelancers/search/route.ts` - migrated to Drizzle, both profile and portfolio queries replaced

## Decisions Made

- **Auth helper keeps Supabase auth:** getCurrentUser() still calls supabase.auth.getUser() — this is intentional. Auth migration is Phase 12. The helper isolates the change to one file.
- **searchFreelancers uses sql template for @> operator:** Drizzle's arrayContains helper targets JSONB, not text[]. Used sql raw template for the @> text[] array containment check. This is correct and type-safe via sql tag.
- **Portfolio counts via grouped count query:** Fetched as a single GROUP BY query on portfolioProjects filtered by freelancer IDs — more efficient than N+1 queries.
- **Slug/username generation in query functions:** Moved from route handlers to upsertCompanyProfile / upsertFreelancerProfile to keep route handlers thin.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Query function pattern established — Plans 02-04 can follow the same (db, params) signature
- Auth helper ready — all remaining route migrations in Plans 02-04 use getCurrentUser()
- packages/database barrel export includes all query functions — no import path changes needed
- KYC, jobs, admin, and portfolio routes still on Supabase .from() — covered by Plans 02-04

---
*Phase: 10-api-route-migration*
*Completed: 2026-03-15*
