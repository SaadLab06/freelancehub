---
phase: 10-api-route-migration
plan: "02"
subsystem: api
tags: [drizzle, postgres, nextjs, api-routes, jobs, bookmarks, meilisearch]

# Dependency graph
requires:
  - phase: 10-api-route-migration
    plan: "01"
    provides: getCurrentUser() auth helper, getCompanyByUserId, query function pattern, db client

provides:
  - getPublishedJobs, getJobBySlug, getCompanyJobs, getJobOwnedByCompany, createJob, updateJob, closeJob, insertScreeningQuestions, deleteScreeningQuestions, searchJobsFallback query functions in packages/database/src/queries/jobs.ts
  - toggleBookmark, getBookmarkedJobs query functions in packages/database/src/queries/bookmarks.ts
  - All job/bookmark query functions exported from @freelancehub/database barrel
  - 7 migrated API routes (jobs listing, job detail, bookmark toggle, bookmarks list, job search, company jobs CRUD) using Drizzle exclusively

affects: [10-03, 10-04]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Screening question count via grouped COUNT query on screeningQuestions (same pattern as portfolio counts in Plan 01)"
    - "Bookmark toggle: fetch freelancer profile by user_id, then check/insert/delete in jobBookmarks"
    - "searchJobsFallback returns { hits, totalHits } matching Meilisearch response shape"
    - "Meilisearch primary search path preserved unchanged — only ILIKE fallback migrated"
    - "syncJobToIndex called with data from Drizzle query results (structurally compatible with JobListing)"
    - "generateSlug stays in route file — slug generation is application logic, not a query concern"

key-files:
  created:
    - packages/database/src/queries/jobs.ts
    - packages/database/src/queries/bookmarks.ts
  modified:
    - packages/database/src/queries/index.ts
    - apps/web/src/app/api/jobs/route.ts
    - apps/web/src/app/api/jobs/[slug]/route.ts
    - apps/web/src/app/api/jobs/[slug]/bookmark/route.ts
    - apps/web/src/app/api/jobs/bookmarks/route.ts
    - apps/web/src/app/api/jobs/search/route.ts
    - apps/web/src/app/api/company/jobs/route.ts
    - apps/web/src/app/api/company/jobs/[id]/route.ts

key-decisions:
  - "generateSlug kept in company/jobs/route.ts — slug generation is application logic, not a query concern"
  - "searchJobsFallback returns hits.length as totalHits (no separate count query) — matches original Supabase fallback behavior"
  - "toggleBookmark receives freelancerId (user.id) and resolves freelancer profile id internally — keeps route handlers thin"
  - "Response JSON contracts preserved exactly — frontend code unaffected by migration"
  - "syncJobToIndex receives Drizzle query result objects — structurally compatible with JobListing type"

requirements-completed: [DBLR-02, DBLR-03]

# Metrics
duration: 7min
completed: 2026-03-15
---

# Phase 10 Plan 02: API Route Migration (Jobs Domain) Summary

**Drizzle job and bookmark query modules (12 functions) created; 7 job API routes fully migrated from Supabase to Drizzle with Meilisearch sync preserved**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-15T14:34:15Z
- **Completed:** 2026-03-15T14:41:00Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments

- Created `packages/database/src/queries/jobs.ts` with 10 query functions covering all job domain operations: list, detail, company CRUD, screening questions, search fallback
- Created `packages/database/src/queries/bookmarks.ts` with `toggleBookmark` and `getBookmarkedJobs` functions
- Exported all new functions from the `@freelancehub/database` barrel via `queries/index.ts`
- Migrated 7 API route files — zero `supabase.from()` calls remain in job or company/jobs routes
- Meilisearch primary search path left completely unchanged; only the Supabase ILIKE fallback was replaced
- `syncJobToIndex` / `removeJobFromIndex` calls preserved in `company/jobs/route.ts` and `company/jobs/[id]/route.ts`
- `pnpm build` passes with zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Create job and bookmark query functions** - `b9c91ed` (feat)
2. **Task 2: Migrate all job route files to Drizzle** - `cdec8ea` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `packages/database/src/queries/jobs.ts` — 10 query functions: getPublishedJobs (join + sq count), getJobBySlug (join + sq fetch), getCompanyJobs (sq count), getJobOwnedByCompany (sq fetch), createJob, insertScreeningQuestions, deleteScreeningQuestions, updateJob (partial updates), closeJob, searchJobsFallback (ILIKE with company join)
- `packages/database/src/queries/bookmarks.ts` — toggleBookmark (profile lookup + job lookup + check/insert/delete), getBookmarkedJobs (3-table join + sq count)
- `packages/database/src/queries/index.ts` — added `export * from './jobs'` and `export * from './bookmarks'`
- `apps/web/src/app/api/jobs/route.ts` — getPublishedJobs replaces Supabase join query with count
- `apps/web/src/app/api/jobs/[slug]/route.ts` — getJobBySlug replaces Supabase .single() with nested join
- `apps/web/src/app/api/jobs/[slug]/bookmark/route.ts` — toggleBookmark replaces 4 separate Supabase queries
- `apps/web/src/app/api/jobs/bookmarks/route.ts` — getBookmarkedJobs replaces Supabase 3-table join
- `apps/web/src/app/api/jobs/search/route.ts` — searchJobsFallback replaces Supabase ILIKE fallback; Meilisearch block unchanged
- `apps/web/src/app/api/company/jobs/route.ts` — getCompanyJobs + createJob + insertScreeningQuestions replace Supabase queries; syncJobToIndex preserved using Drizzle profile data
- `apps/web/src/app/api/company/jobs/[id]/route.ts` — getJobOwnedByCompany + updateJob + closeJob + deleteScreeningQuestions + insertScreeningQuestions replace Supabase queries; syncJobToIndex/removeJobFromIndex preserved

## Decisions Made

- **generateSlug stays in route file:** Slug generation depends on randomness and is application logic, not a data query concern. Kept in `company/jobs/route.ts` unchanged.
- **searchJobsFallback totalHits is hits.length:** The original Supabase ILIKE fallback also returned `hits.length` as `totalHits` (no count query). Preserved the same behavior — no regression.
- **toggleBookmark resolves freelancer profile internally:** The query function accepts `freelancerId` (user.id) and internally fetches the freelancer profile by user_id. This keeps route handlers free of multi-step lookups.
- **syncJobToIndex gets Drizzle result objects:** The Drizzle `.returning()` result from `createJob` and the `getJobOwnedByCompany` result are structurally compatible with `JobListing` (same column names and types). TypeScript confirms this at build time.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Jobs and bookmark queries available from `@freelancehub/database` — Plans 03-04 can import them if needed
- KYC, admin, and portfolio routes still on Supabase `.from()` — covered by Plans 03-04
- All job routes migrated — the largest and most complex domain is done

## Self-Check: PASSED

All created files exist on disk. Both task commits (b9c91ed, cdec8ea) verified in git log.

---
*Phase: 10-api-route-migration*
*Completed: 2026-03-15*
