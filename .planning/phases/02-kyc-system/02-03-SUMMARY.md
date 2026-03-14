---
phase: 02-kyc-system
plan: 03
subsystem: api, ui
tags: [nextjs, supabase, admin, kyc, tailwind, typescript]

# Dependency graph
requires:
  - phase: 02-kyc-system
    plan: 01
    provides: "kyc_submissions, kyc_documents tables, private kyc-documents bucket, KycSubmission/KycDocument TypeScript types, admin role"

provides:
  - "GET /api/admin/kyc — list submissions with freelancer join, status filter, pagination"
  - "GET /api/admin/kyc/[id]/documents — signed URLs (1h) from private kyc-documents bucket"
  - "POST /api/admin/kyc/[id]/review — approve/reject/request-more-info with structured feedback"
  - "Admin layout with role gate (/admin/* admin-only)"
  - "/admin/kyc page with KycReviewQueue card grid component"
  - "KycReviewModal with document viewer and 3-action tabs"
  - "Middleware updated for admin route protection and role-aware redirects"

affects: [02-04-verification-gates, 07-admin-crm]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Untyped admin client cast pattern — createAdminClient without Database generic to bypass Supabase Update type inference returning never"
    - "Signed URL document access pattern — admin fetches time-limited (1h) signed URLs from private storage bucket"
    - "Role-gated layout pattern — Server Component layout checks role and redirects unauthorized users"

key-files:
  created:
    - apps/web/src/app/api/admin/kyc/route.ts
    - apps/web/src/app/api/admin/kyc/[id]/review/route.ts
    - apps/web/src/app/api/admin/kyc/[id]/documents/route.ts
    - apps/web/src/app/admin/layout.tsx
    - apps/web/src/app/admin/kyc/page.tsx
    - apps/web/src/components/admin/KycReviewQueue.tsx
    - apps/web/src/components/admin/KycReviewModal.tsx
  modified:
    - apps/web/src/lib/supabase/middleware.ts

key-decisions:
  - "Untyped admin client (no Database generic) bypasses Supabase Update type inference returning never — same workaround pattern as other server components"
  - "Admin redirects to /admin/kyc when visiting /company/* or /freelancer/* — role-aware cross-path redirects in middleware"

patterns-established:
  - "Untyped admin client: createAdminClient() with explicit as { data: T } cast for update/insert operations"
  - "Signed URL access: storage.from('kyc-documents').createSignedUrl(path, 3600) in server route"
  - "Admin layout gate: Server Component checks role, redirects non-admin to role-appropriate dashboard"

requirements-completed: [KYC-03]

# Metrics
duration: 8min
completed: 2026-03-14
---

# Phase 2 Plan 03: Admin KYC Review Queue with Card Grid, Document Viewer, and Approve/Reject/Request-More-Info

**Admin KYC review queue with signed-URL document viewer, three-action review modal (approve/reject/request-more-info with checklist), card grid UI, and role-gated /admin/* layout**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-14T20:48:32Z
- **Completed:** 2026-03-14T20:56:30Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Built 3 admin API routes: queue listing with freelancer join, signed URL generation for private docs, and review action handler (approve/reject/request-more-info)
- KycReviewQueue client component: responsive card grid (1/2/3 cols), status badge filter bar, oldest/newest sort toggle, stats summary, pagination
- KycReviewModal client component: document viewer with click-to-expand images, 3-tab action section with approve/reject/request-more-info checklist, per-document flagging, toast feedback
- Admin layout Server Component with role gate — non-admins redirected to role-appropriate dashboard
- Middleware updated to handle /admin/* routes and cross-role redirects for admin users
- pnpm type-check and pnpm build both pass (0 errors)

## Task Commits

Each task was committed atomically:

1. **Task 1: Admin API routes for KYC queue listing, document access, and review actions** - `56190dc` (feat)
2. **Task 2: Admin layout, KYC queue page with card grid, and review modal** - `41f7309` (feat)

**Plan metadata:** (docs commit — see state updates)

## Files Created/Modified
- `apps/web/src/app/api/admin/kyc/route.ts` - GET: list submissions with freelancer join (full_name, avatar_url, username, email), status filter, sort, pagination; uses admin client with service role key
- `apps/web/src/app/api/admin/kyc/[id]/documents/route.ts` - GET: fetch kyc_documents for submission and generate 1h signed URLs from private kyc-documents bucket
- `apps/web/src/app/api/admin/kyc/[id]/review/route.ts` - POST: approve (triggers DB verification), reject (stores notes), request_more_info (stores checklist + flags documents)
- `apps/web/src/app/admin/layout.tsx` - Server Component layout with admin role check, sidebar nav with KYC Reviews link
- `apps/web/src/app/admin/kyc/page.tsx` - Server Component shell page rendering KycReviewQueue
- `apps/web/src/components/admin/KycReviewQueue.tsx` - Client Component: card grid, filter bar, sort toggle, stats, pagination, opens review modal
- `apps/web/src/components/admin/KycReviewModal.tsx` - Client Component: document viewer with signed URLs, approve/reject/request-more-info tabs, checklist, per-document flags, toast
- `apps/web/src/lib/supabase/middleware.ts` - Added /admin/* route protection + admin role redirects

## Decisions Made
- Untyped admin client (without `<Database>` generic) bypasses the Supabase TypeScript inference issue where `.update()` returns `never` when the Database generic is applied. This is the same workaround pattern established in Plan 01-05.
- Admin users visiting /company/* or /freelancer/* are redirected to /admin/kyc rather than the previous fallback paths.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Supabase Update type inference issue: `.update()` returns `never` when using typed `createAdminClient<Database>()`. Fixed by using untyped `createAdminClient()` with explicit `as { data: T | null, error: ... }` casts. This is consistent with the documented pattern from Plan 01-05.

## User Setup Required

None - no external service configuration required. Routes are functional once the Supabase environment variables are set and the schema from Plan 01 is applied.

## Next Phase Readiness
- Admin KYC review queue is complete — Plan 04 (verification gates) can now add KYC status checks on job application flow
- Admin can approve submissions which auto-triggers is_kyc_verified=TRUE via DB trigger from Plan 01
- Signed URL pattern established for secure document access in other admin contexts

---
*Phase: 02-kyc-system*
*Completed: 2026-03-14*
