---
phase: 10-api-route-migration
plan: "03"
subsystem: api
tags: [drizzle, postgres, nextjs, api-routes, kyc, notifications, query-functions]

# Dependency graph
requires:
  - phase: 10-api-route-migration
    plan: "01"
    provides: Query function pattern (db, params), getCurrentUser() auth helper, getUserRole, @freelancehub/database barrel exports
  - phase: 09-drizzle-schema-database-package
    provides: kycSubmissions, kycDocuments, kycNotifications, freelancerProfiles, users schema tables

provides:
  - getKycSubmission, getKycDocuments, createKycSubmission, updateKycSubmissionStatus, upsertKycDocument, getKycQueue, flagKycDocuments, getFreelancerInfoForKyc in packages/database/src/queries/kyc.ts
  - getNotifications, getUnreadCount, markNotificationsRead, markAllNotificationsRead, insertNotification in packages/database/src/queries/notifications.ts
  - 7 KYC/admin/notification routes fully migrated to Drizzle data queries
  - Supabase admin client removed from all KYC routes except where Storage calls remain (Phase 11 scope)

affects: [10-04, 11-storage-migration, 12-auth-migration]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "KYC queue uses single Drizzle JOIN query (submissions + freelancer_profiles + users) replacing dual Supabase queries"
    - "Supabase Storage calls preserved with Phase 11 comment — only in upload-document and admin/documents routes"
    - "flagKycDocuments iterates per-document in a loop (each update targeted by submission_id + document_type)"
    - "getFreelancerInfoForKyc uses INNER JOIN on submissions → users for email lookup in one query"

key-files:
  created:
    - packages/database/src/queries/kyc.ts
    - packages/database/src/queries/notifications.ts
  modified:
    - packages/database/src/queries/index.ts
    - apps/web/src/app/api/kyc/status/route.ts
    - apps/web/src/app/api/kyc/submit/route.ts
    - apps/web/src/app/api/kyc/upload-document/route.ts
    - apps/web/src/app/api/kyc/notifications/route.ts
    - apps/web/src/app/api/admin/kyc/route.ts
    - apps/web/src/app/api/admin/kyc/[id]/review/route.ts
    - apps/web/src/app/api/admin/kyc/[id]/documents/route.ts

key-decisions:
  - "KYC submit route no longer needs admin client — Drizzle db has full table access (no RLS), so updateKycSubmissionStatus works with db directly"
  - "getKycQueue uses a single LEFT JOIN (kycSubmissions → freelancerProfiles → users) replacing two Supabase queries (submissions + separate email fetch)"
  - "KycSubmissionWithFreelancer type exported from packages/database/src/queries/kyc.ts and re-exported from admin/kyc route for consumer compatibility"
  - "Supabase Storage calls retained with explicit Phase 11 comments in upload-document and admin/documents routes"

patterns-established:
  - "Pattern: Admin client removed from data routes — Drizzle pg.Pool has full DB access without RLS bypass needed"
  - "Pattern: KycDocumentResult type defined in query module and exported through package barrel"

requirements-completed: [DBLR-02, DBLR-03]

# Metrics
duration: 6min
completed: 2026-03-15
---

# Phase 10 Plan 03: KYC and Notifications Route Migration Summary

**Drizzle query modules for KYC (8 functions) and notifications (5 functions), with 7 routes migrated — admin client removed from all non-Storage routes, getKycQueue consolidates 2 Supabase queries into 1 JOIN**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-15T14:34:06Z
- **Completed:** 2026-03-15T14:40:00Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments

- Created `packages/database/src/queries/kyc.ts` with 8 typed query functions covering the full KYC lifecycle (submission create/read/update, document upsert/list, admin queue, document flagging, freelancer info lookup)
- Created `packages/database/src/queries/notifications.ts` with 5 typed query functions for in-app notification management
- Migrated 7 route files — kyc/status, kyc/submit, kyc/upload-document, kyc/notifications, admin/kyc, admin/kyc/[id]/review, admin/kyc/[id]/documents — to Drizzle; zero `supabase.from()` calls remain
- Supabase admin client fully removed from 5 of 7 routes; retained only in upload-document and admin/documents for Storage operations (Phase 11 scope)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create KYC and notification query functions** - `aeed4f2` (feat)
2. **Task 2: Migrate KYC, admin KYC, and notification routes to Drizzle** - `867f8e4` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `packages/database/src/queries/kyc.ts` - 8 KYC query functions: getKycSubmission, getKycDocuments, createKycSubmission, updateKycSubmissionStatus, upsertKycDocument, getKycQueue, flagKycDocuments, getFreelancerInfoForKyc
- `packages/database/src/queries/notifications.ts` - 5 notification query functions: getNotifications, getUnreadCount, markNotificationsRead, markAllNotificationsRead, insertNotification
- `packages/database/src/queries/index.ts` - added exports for kyc and notifications modules
- `apps/web/src/app/api/kyc/status/route.ts` - replaced 3 Supabase queries with getCurrentUser + getUserRole + getKycSubmission + getKycDocuments
- `apps/web/src/app/api/kyc/submit/route.ts` - removed createAdminClient (Drizzle has full access), use updateKycSubmissionStatus
- `apps/web/src/app/api/kyc/upload-document/route.ts` - Drizzle for data ops (role check, submission upsert, document upsert), Storage-only admin client kept
- `apps/web/src/app/api/kyc/notifications/route.ts` - admin client fully removed, Drizzle notification queries
- `apps/web/src/app/api/admin/kyc/route.ts` - both createClient and createAdminClient removed, getKycQueue replaces dual queries
- `apps/web/src/app/api/admin/kyc/[id]/review/route.ts` - admin client fully removed, updateKycSubmissionStatus + flagKycDocuments + insertNotification
- `apps/web/src/app/api/admin/kyc/[id]/documents/route.ts` - Drizzle for document listing, Storage admin client kept for signed URLs

## Decisions Made

- **KYC submit no longer needs admin client bypass:** The original code created an admin Supabase client just to update `kyc_submissions.status` (to bypass RLS). With Drizzle's `pg.Pool`, there is no RLS — `db` has full table access. `updateKycSubmissionStatus` works directly.
- **getKycQueue as single JOIN:** Instead of two Supabase queries (fetch submissions, then fetch emails for each user), `getKycQueue` does one `SELECT` with `LEFT JOIN freelancer_profiles` and `LEFT JOIN users` — cleaner and more efficient.
- **KycSubmissionWithFreelancer exported from database package:** The type was previously defined locally in `admin/kyc/route.ts`. It's now defined in `packages/database/src/queries/kyc.ts` and re-exported via barrel so admin/kyc/route.ts just re-exports it for consumer compatibility.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- KYC and notification query infrastructure complete — Plan 04 can follow the same (db, params) pattern
- 3 of 4 migration plans complete — Plan 04 (jobs, portfolio, remaining routes) is the final wave
- Supabase admin client now confined to 2 routes awaiting Phase 11 (Storage migration)
- pnpm build passes — zero TypeScript errors across all migrated routes

---
*Phase: 10-api-route-migration*
*Completed: 2026-03-15*
