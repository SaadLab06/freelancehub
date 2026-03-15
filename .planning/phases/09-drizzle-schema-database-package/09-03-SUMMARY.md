---
phase: 09-drizzle-schema-database-package
plan: 03
subsystem: database
tags: [drizzle-orm, typescript, type-inference, supabase, postgres]

# Dependency graph
requires:
  - phase: 09-01
    provides: Drizzle schema tables and pgEnums for all 12 tables
  - phase: 09-02
    provides: Drizzle relations, db client, drizzle-kit config

provides:
  - Drizzle-inferred types replacing all manual TypeScript interfaces
  - packages/database barrel export (db client + schema + types + legacy Supabase client)
  - Consumer code updated for Drizzle type differences (Date vs string, string vs number for numeric)

affects: [10-api-route-migration, 12-auth-migration, 15-cleanup]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - InferSelectModel/InferInsertModel for all 12 tables — schema as single source of truth
    - Drizzle numeric() returns string | null (parseFloat before arithmetic or display)
    - Drizzle timestamp() returns Date | null (not string)
    - Drizzle text().array() returns string[] | null even with .default([])
    - Drizzle boolean().default(false) returns boolean | null

key-files:
  created: []
  modified:
    - packages/database/src/types.ts
    - packages/database/src/index.ts
    - packages/database/src/client.ts
    - apps/web/src/lib/supabase/server.ts
    - apps/web/src/lib/supabase/client.ts
    - apps/web/src/lib/supabase/middleware.ts
    - apps/web/src/lib/meilisearch/sync.ts
    - apps/web/src/components/jobs/JobBoard.tsx
    - apps/web/src/components/jobs/JobDetail.tsx
    - apps/web/src/components/jobs/JobListRow.tsx
    - apps/web/src/components/jobs/CompanyJobDashboard.tsx
    - apps/web/src/components/portfolio/PortfolioGallery.tsx
    - apps/web/src/components/portfolio/PortfolioManager.tsx
    - apps/web/src/components/admin/KycReviewQueue.tsx
    - apps/web/src/components/freelancer/KycWizard.tsx
    - apps/web/src/components/ui/NotificationBell.tsx

key-decisions:
  - "KycAdminChecklistItem kept as string union type (not inferred from schema) — admin_checklist is TEXT[] in schema but the literal union is needed for Record<KycAdminChecklistItem, string> component usage"
  - "Removed Database generic from all Supabase client calls — untyped Supabase client is correct for migration period"
  - "Drizzle numeric() returns string | null not number | null — consumer code uses parseFloat where arithmetic is needed"
  - "Date utility functions updated to accept Date | string | null — works with both Drizzle Date returns and existing string data from Supabase"

patterns-established:
  - "Pattern 1: For numeric columns (budget, rates), use parseFloat() at display/computation sites — Drizzle returns string"
  - "Pattern 2: For timestamp columns, helper functions accept Date | string | null — instanceof Date check before new Date()"
  - "Pattern 3: For array columns with defaults, use ?? [] at usage sites — Drizzle returns null not empty array"
  - "Pattern 4: For boolean columns with defaults, use ?? false at boolean assignment sites"

requirements-completed: [DBLR-04]

# Metrics
duration: 45min
completed: 2026-03-15
---

# Phase 09 Plan 03: Export db + schema + types from packages/database — Summary

**Drizzle-inferred types replace all manual TypeScript interfaces; database package is now the single source of truth for schema and types; pnpm type-check passes across the monorepo**

## Performance

- **Duration:** 45 min
- **Started:** 2026-03-15T00:00:00Z
- **Completed:** 2026-03-15T00:45:00Z
- **Tasks:** 4
- **Files modified:** 25

## Accomplishments

- Replaced 12 manual TypeScript interfaces + Supabase `Database` interface in `types.ts` with `InferSelectModel`/`InferInsertModel` from Drizzle
- Updated `packages/database/src/index.ts` to export the Drizzle client (`db`), all schema tables/enums, and all inferred types alongside legacy Supabase client
- Removed `Database` generic from all Supabase client instantiations across 4 files (client.ts, server.ts, middleware.ts, kyc routes)
- Fixed all consumer type errors from Drizzle's more precise types — 19 files updated, zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Tasks 1-3: Rewrite types.ts, update index.ts, fix Supabase clients** - `a3d5e29` (feat)
2. **Task 4: Update consumer files for Drizzle type differences** - `7e3b070` (fix)

**Plan metadata:** committed with this SUMMARY

## Files Created/Modified

- `packages/database/src/types.ts` — Rewritten with InferSelectModel/InferInsertModel for all 12 tables; Supabase Database interface removed; KycAdminChecklistItem kept as string union
- `packages/database/src/index.ts` — Now exports: db client, Database type (Drizzle), all schema, all types, legacy Supabase client
- `packages/database/src/client.ts` — Removed Database generic import from Supabase client factory
- `apps/web/src/lib/supabase/server.ts` — Removed Database generic from createServerClient
- `apps/web/src/lib/supabase/client.ts` — Removed Database generic from createBrowserClient
- `apps/web/src/lib/supabase/middleware.ts` — Removed Database import and generic from createServerClient
- `apps/web/src/app/api/admin/kyc/route.ts` — Removed Database generic from createAdminClient
- `apps/web/src/app/api/admin/kyc/[id]/documents/route.ts` — Removed Database generic from createAdminClient
- `apps/web/src/app/api/company/jobs/[id]/route.ts` — updatePayload changed to Record<string, unknown> to avoid Drizzle type conflicts
- `apps/web/src/lib/meilisearch/sync.ts` — parseFloat for numeric fields, .toISOString() for Date timestamps
- `apps/web/src/components/jobs/CompanyJobDashboard.tsx` — formatDate accepts Date|string|null, parseFloat for budget display
- `apps/web/src/components/jobs/JobDetail.tsx` — formatDate accepts Date|string|null, parseFloat for budget/rate display, milestones type guarded
- `apps/web/src/components/jobs/JobListRow.tsx` — formatRelativeDate accepts Date|string|null
- `apps/web/src/components/jobs/JobBoard.tsx` — Normalize SearchHit: string dates→Date, numeric→string, milestones typed as unknown
- `apps/web/src/components/admin/KycReviewQueue.tsx` — daysWaiting/formatDate accept Date|string|null
- `apps/web/src/components/freelancer/KycWizard.tsx` — Cast item to KycAdminChecklistItem for Record indexing
- `apps/web/src/components/portfolio/PortfolioGallery.tsx` — skills ?? [] for null array handling
- `apps/web/src/components/portfolio/PortfolioManager.tsx` — skills ?? [] for null array handling
- `apps/web/src/components/ui/NotificationBell.tsx` — timeAgo accepts Date|string|null

## Decisions Made

- **KycAdminChecklistItem as string union:** The `admin_checklist` column is `TEXT[]` in schema, so Drizzle infers `string[]`. But components use `Record<KycAdminChecklistItem, string>` as a typed map of issues. Keeping the string union type enables this pattern without breaking the checklist UI. The values match exactly what the app writes to the DB.
- **Removed Supabase Database generic:** The old `createClient<Database>(...)` used the Supabase-style `Database` interface for row-level type inference. Since we're migrating away from Supabase and the `Database` type now refers to `typeof db` (Drizzle), removing the generic is the correct transition step. The Supabase client still works — it just loses type inference on `.from()` queries (which are already being replaced in Phase 10).
- **Drizzle numeric() returns string:** PostgreSQL `NUMERIC` type has arbitrary precision. Drizzle returns it as string to avoid float precision loss. Consumer display code now uses `parseFloat()` where needed. Future Phase 10 Drizzle queries will have the same behavior.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Drizzle type differences causing TypeScript errors in 19 consumer files**
- **Found during:** Task 4 (Update consumer files)
- **Issue:** Drizzle's inferred types differ from the old manual interfaces in 4 ways: timestamps are `Date | null` (not `string`), numeric columns are `string | null` (not `number | null`), array columns with defaults are `string[] | null` (not `string[]`), boolean columns with defaults are `boolean | null` (not `boolean`). These differences caused 25 TypeScript errors across 19 files.
- **Fix:** Updated date utility functions to accept `Date | string | null` using `instanceof Date` guards; added `parseFloat()` for numeric display; added `?? []` for nullable arrays; added `?? false` for nullable booleans; cast KycAdminChecklistItem where needed
- **Files modified:** See files list above (19 consumer files)
- **Verification:** `pnpm type-check` passes with 0 errors (confirmed via `npx turbo type-check --force`)
- **Committed in:** 7e3b070 (Task 4 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — type compatibility bugs)
**Impact on plan:** The plan anticipated consumer file updates but underestimated the scope. The type differences between Drizzle and manual interfaces are systematic and all fixes follow the same patterns. No scope creep.

## Issues Encountered

The plan noted: "Decision: use the Drizzle column name mapping approach where the TypeScript key matches the database column name" — this was already implemented in the schema (e.g., `user_id: uuid('user_id')`). So field names in `$inferSelect` match the old manual interface field names exactly. No breaking field name changes were needed.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- `packages/database` is the single source of truth: schema defines SQL structure and TypeScript types
- All 30+ API routes still use Supabase queries (legacy client exported from index) — ready for Phase 10 migration
- Drizzle client (`db`) exported and ready to use in new routes
- Type patterns established for Drizzle differences (numeric as string, timestamps as Date) — Phase 10 developers will see consistent behavior

---
*Phase: 09-drizzle-schema-database-package*
*Completed: 2026-03-15*
