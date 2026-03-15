---
phase: 10-api-route-migration
plan: "04"
subsystem: api
tags: [drizzle, postgres, nextjs, api-routes, query-functions, portfolio, storage]

# Dependency graph
requires:
  - phase: 10-api-route-migration
    plan: "01"
    provides: getCurrentUser() auth helper, getFreelancerByUserId, getUserRole, query infrastructure

provides:
  - getPortfolioProjects, getPortfolioProjectCount, createPortfolioProject, getPortfolioProjectOwned,
    updatePortfolioProject, deletePortfolioProject, insertPortfolioAttachment, deletePortfolioAttachments,
    getPortfolioAttachments, getPortfolioProjectWithAttachments in packages/database/src/queries/portfolio.ts
  - 6 migrated route files — all data queries use Drizzle, Storage calls preserved with Phase 11 comment
  - Zero supabase.from() data query calls in any API route across the entire codebase

affects: [11-storage-migration, 12-auth-migration, 13-authorization-layer]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Portfolio query functions follow established (db, params) signature pattern"
    - "Relational query using db.query.portfolioProjects.findMany({ with: { portfolioAttachments: true } })"
    - "Storage-only routes retain adminClient for Supabase Storage with Phase 11 comment"
    - "getPortfolioProjectOwned combines fetch + ownership check in one function"
    - "insertPortfolioAttachment with .catch() for cleanup on DB insert failure"

key-files:
  created:
    - packages/database/src/queries/portfolio.ts
  modified:
    - packages/database/src/queries/index.ts
    - apps/web/src/app/api/freelancer/portfolio/route.ts
    - apps/web/src/app/api/freelancer/portfolio/[id]/route.ts
    - apps/web/src/app/api/freelancer/portfolio/upload/route.ts
    - apps/web/src/app/api/freelancer/avatar-upload/route.ts
    - apps/web/src/app/api/company/logo-upload/route.ts
    - apps/web/src/app/api/admin/meilisearch/sync/route.ts

key-decisions:
  - "getPortfolioProjectOwned returns null for both missing and unauthorized projects — prevents enumeration"
  - "Storage adminClient kept with // Supabase Storage — will be migrated to S3 in Phase 11 comment"
  - "deletePortfolioAttachments scoped to projectId to prevent cross-project deletions"
  - "insertPortfolioAttachment uses .catch() to clean up Storage on DB insert failure"
  - "meilisearch sync internal fullReindex() Supabase usage is acceptable — only route handler required clean migration"

requirements-completed: [DBLR-02, DBLR-03]

# Metrics
duration: 6min
completed: 2026-03-15
---

# Phase 10 Plan 04: Portfolio Routes + Final Migration Verification Summary

**Portfolio query module (10 functions) + 6 API routes migrated + full codebase verified: zero supabase.from() data calls in any API route**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-15T14:34:14Z
- **Completed:** 2026-03-15T14:40:02Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- Created `packages/database/src/queries/portfolio.ts` with 10 query functions covering all portfolio CRUD + attachment operations
- Migrated `portfolio/route.ts` (GET+POST) — removed all `supabase.from()` calls, uses Drizzle relational queries
- Migrated `portfolio/[id]/route.ts` (PUT+DELETE) — Drizzle for all data queries, adminClient Storage preserved with Phase 11 comment
- Migrated `portfolio/upload/route.ts` (POST) — Drizzle for freelancer/project checks and attachment insert, adminClient Storage preserved
- Migrated `avatar-upload/route.ts` and `logo-upload/route.ts` — replaced `createClient` auth with `getCurrentUser()`, no data queries to migrate
- Migrated `admin/meilisearch/sync/route.ts` — replaced `supabase.from('users')` data query with `getUserRole(db)`
- Full verification: zero `createClient` from `@/lib/supabase/server` in any API route, `@supabase/supabase-js` present only in 6 storage routes, `pnpm build` passes

## Task Commits

Each task was committed atomically:

1. **Task 1: Create portfolio query functions and migrate portfolio routes** - `6bdb290` (feat)
2. **Task 2: Migrate storage-only and admin routes, then verify full migration** - `6517b25` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `packages/database/src/queries/portfolio.ts` — 10 query functions: getPortfolioProjects, getPortfolioProjectCount, createPortfolioProject, getPortfolioProjectOwned, updatePortfolioProject, deletePortfolioProject, insertPortfolioAttachment, deletePortfolioAttachments, getPortfolioAttachments, getPortfolioProjectWithAttachments
- `packages/database/src/queries/index.ts` — added `export * from './portfolio'`
- `apps/web/src/app/api/freelancer/portfolio/route.ts` — Drizzle GET+POST, removed supabase.from() calls
- `apps/web/src/app/api/freelancer/portfolio/[id]/route.ts` — Drizzle data queries, adminClient for Storage
- `apps/web/src/app/api/freelancer/portfolio/upload/route.ts` — Drizzle for data, adminClient for Storage upload
- `apps/web/src/app/api/freelancer/avatar-upload/route.ts` — getCurrentUser() replaces createClient auth
- `apps/web/src/app/api/company/logo-upload/route.ts` — getCurrentUser() replaces createClient auth
- `apps/web/src/app/api/admin/meilisearch/sync/route.ts` — getUserRole(db) replaces supabase.from('users')

## Decisions Made

- **getPortfolioProjectOwned returns null for unauthorized projects:** Combines fetch + ownership check — returns null for both "not found" and "wrong owner" to prevent enumeration attacks.
- **Storage adminClient retained with Phase 11 comment:** Supabase Storage operations (upload/remove/getPublicUrl) are explicitly preserved with `// Supabase Storage — will be migrated to S3 in Phase 11`.
- **deletePortfolioAttachments scoped to projectId:** The delete query uses `AND project_id = $projectId` to prevent cross-project attachment deletions.
- **meilisearch sync internal usage acceptable:** `fullReindex()` may internally call Supabase to fetch jobs — that is acceptable. Only the route handler itself was required to be clean.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added jobs.ts export to queries/index.ts**
- **Found during:** Task 1 — discovered queries/index.ts was missing `export * from './jobs'` and `export * from './bookmarks'`
- **Issue:** jobs.ts and bookmarks.ts existed in queries/ from Plans 02/03 but were not exported from the barrel index
- **Fix:** Added missing exports to queries/index.ts (tooling also auto-added them)
- **Files modified:** packages/database/src/queries/index.ts
- **Commit:** 6bdb290

## Final Verification Results

1. `grep -rn "\.from("` in API routes — only `adminClient.storage.from()` calls remain (6 storage routes)
2. `grep -rn "import.*createClient.*from.*@/lib/supabase"` — ZERO matches in any API route
3. `grep -rn "@supabase/supabase-js"` — exactly 6 routes: admin/kyc/[id]/documents, company/logo-upload, freelancer/avatar-upload, freelancer/portfolio/upload, freelancer/portfolio/[id], kyc/upload-document
4. `pnpm build` — PASSED with zero errors (20.74s)
5. Query file count: 10 files in packages/database/src/queries/ (index.ts + 9 modules)

## Phase 10 Completion Status

Phase 10 (API Route Migration) is now complete:
- Plan 01: Auth helper + profile/skills routes (4 routes) — COMPLETE
- Plan 02: KYC routes (migrated in plan 02) — COMPLETE
- Plan 03: Jobs + bookmarks routes — COMPLETE
- Plan 04: Portfolio + upload + meilisearch sync (6 routes) — COMPLETE

All 30+ API routes now use Drizzle for data queries. Supabase retained only for:
- Auth (getCurrentUser() wrapper — to be migrated in Phase 12)
- Storage (6 upload/document routes — to be migrated in Phase 11)

## Issues Encountered

None beyond the auto-fixed index.ts export gap.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Phase 11 (Storage Migration): 6 routes identified with Supabase Storage adminClient usage, all annotated with Phase 11 comments
- Phase 12 (Auth Migration): getCurrentUser() is the single isolation point — updating one file migrates all routes
- Phase 13 (Authorization Layer): Route handlers use explicit Drizzle queries — RLS removal will not affect app-layer guards

---
*Phase: 10-api-route-migration*
*Completed: 2026-03-15*
