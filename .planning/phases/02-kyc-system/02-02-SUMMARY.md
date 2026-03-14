---
phase: 02-kyc-system
plan: 02
subsystem: kyc-wizard
tags: [next.js, supabase, storage, kyc, file-upload, wizard, react]

# Dependency graph
requires:
  - phase: 02-kyc-system
    plan: 01
    provides: "kyc_submissions + kyc_documents tables, private kyc-documents storage bucket, TypeScript KYC interfaces"
provides:
  - "POST /api/kyc/upload-document — validates, uploads to private bucket, upserts kyc_documents record"
  - "GET /api/kyc/status — returns full submission + documents state"
  - "POST /api/kyc/submit — validates completeness, transitions draft → pending_review"
  - "KycWizard client component — 4-step wizard with auto-save, resubmission mode, pending review state"
  - "/freelancer/kyc page — server component with auth gate and approved success state"
  - "Dashboard KYC status card — contextual CTA per submission state"
affects: [02-03-admin-review, 02-04-verification-gates]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Auto-save on file select — document uploads immediately via fetch POST FormData to /api/kyc/upload-document, no explicit save button"
    - "Wizard resume — page loads /api/kyc/status server-side and passes initialSubmission + initialDocuments to KycWizard; client resumes from first incomplete step"
    - "Resubmission targeting — is_flagged reset on re-upload; submit route validates no docs remain flagged before allowing transition"
    - "Admin client for storage — same pattern as avatar-upload route, using SUPABASE_SERVICE_ROLE_KEY for private bucket writes"

key-files:
  created:
    - apps/web/src/app/api/kyc/upload-document/route.ts
    - apps/web/src/app/api/kyc/status/route.ts
    - apps/web/src/app/api/kyc/submit/route.ts
    - apps/web/src/app/freelancer/kyc/page.tsx
    - apps/web/src/components/freelancer/KycWizard.tsx
  modified:
    - apps/web/src/app/freelancer/dashboard/page.tsx

key-decisions:
  - "Upload immediately on file select (auto-save) — no explicit 'upload' button, file input onChange triggers fetch; step advances on success"
  - "Step resume calculates first incomplete step from initialDocuments — wizard restores state without localStorage"
  - "Dashboard KYC card is inline in page.tsx — will be extracted to KycStatusCard.tsx in Plan 02-04 as noted in plan"
  - "Selfie step uses capture='user' for mobile camera access alongside standard file input"

# Metrics
duration: 8min
completed: 2026-03-14
---

# Phase 2 Plan 02: KYC Document Upload Wizard with Auto-save and Resubmission Support

**KYC API routes for private bucket uploads + 4-step guided wizard with immediate auto-save on file select, resume on return, resubmission targeting only flagged documents, and a contextual dashboard KYC status card**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-14T20:47:44Z
- **Completed:** 2026-03-14T20:56:16Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

### Task 1: KYC API Routes
- Created `POST /api/kyc/upload-document`: validates freelancer auth + role, file type (JPEG/PNG/WebP/PDF) + size (10MB), upserts kyc_submission in draft status, uploads to private `kyc-documents` bucket at `{user_id}/{document_type}.{ext}`, upserts kyc_documents record (ON CONFLICT submission_id, document_type)
- Created `GET /api/kyc/status`: returns freelancer's kyc_submission + all kyc_documents, or `{ submission: null, documents: [] }` if not started
- Created `POST /api/kyc/submit`: validates all 3 document types present, validates no flagged docs remain for resubmissions, transitions submission status to `pending_review`
- `GET /api/kyc/submit` also implemented as convenience alias for status

### Task 2: KYC Wizard and Page
- Created `KycWizard.tsx` (330+ lines): 4-step wizard (ID front, ID back, selfie, review & submit)
  - Auto-save: uploads immediately on file select via fetch POST FormData
  - Resume: calculates first incomplete step from `initialDocuments` prop
  - Resubmission mode: amber banner with admin notes + checklist labels, approved docs show green "no action required" badge, flagged docs show amber warning
  - Pending review state: read-only view with clock icon and review message
  - Step indicators: clickable circles showing completed (green check) / active (primary) / pending states
- Created `/freelancer/kyc/page.tsx`: server component with auth gate (redirect to `/auth/login`), role check (company → `/company/dashboard`), fetches KYC state server-side, shows approved success screen or renders wizard
- Updated `/freelancer/dashboard/page.tsx`: added prominent inline KYC status card with state-specific CTAs:
  - Not started → "Start Verification" (green CTA)
  - Draft → "Continue" (green CTA)
  - Pending review → "Verification in Progress" (blue, clock icon, no CTA)
  - Rejected/more_info → "Action Required" (orange warning + "Fix Now" CTA)
  - Approved → "Identity Verified" (green checkmark)

## Task Commits

1. **Task 1: KYC API routes** - `d3eff1f` (feat)
2. **Task 2: KYC wizard page and component** - `a13e51b` (feat)

## Files Created/Modified

- `apps/web/src/app/api/kyc/upload-document/route.ts` — POST: validates, uploads to kyc-documents bucket, upserts document record
- `apps/web/src/app/api/kyc/status/route.ts` — GET: returns current submission + documents
- `apps/web/src/app/api/kyc/submit/route.ts` — POST: validates completeness, transitions to pending_review; GET: status alias
- `apps/web/src/app/freelancer/kyc/page.tsx` — Server component page shell with auth gate and approved success state
- `apps/web/src/components/freelancer/KycWizard.tsx` — 4-step wizard client component (337 lines)
- `apps/web/src/app/freelancer/dashboard/page.tsx` — Added KYC status card with state-specific CTAs

## Decisions Made

- **Auto-save on file select**: file input `onChange` triggers immediate fetch upload — no explicit save button. Step advances automatically on success.
- **Resume without localStorage**: wizard resumes from first incomplete step calculated from `initialDocuments` prop (server-fetched). No client-side persistence needed.
- **Dashboard card is inline**: inline `KycStatusCard` function in `dashboard/page.tsx` as noted in plan — Plan 02-04 will extract it to a proper `KycStatusCard.tsx` component.
- **Selfie uses `capture="user"`**: mobile browsers will open front-facing camera directly; desktop falls back to file picker.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed pre-existing TypeScript errors in untracked admin/kyc routes**
- **Found during:** Task 1 — type-check blocked by `apps/web/src/app/api/admin/kyc/route.ts` and `apps/web/src/app/api/admin/kyc/[id]/review/route.ts`
- **Issue:** `createAdminClient<Database>` with typed Supabase client caused `update()` to reject `Record<string, unknown>` casts; join result typed as `never`
- **Fix:** Removed `Database` generic from `createAdminClient` in both files; used explicit `RawSubmissionWithProfile` cast for join result; removed `as Record<string, unknown>` wrapping from update payloads
- **Files modified:** `apps/web/src/app/api/admin/kyc/route.ts`, `apps/web/src/app/api/admin/kyc/[id]/review/route.ts`
- **Commit:** `d3eff1f` (bundled with Task 1)

**2. [Rule 1 - Bug] Fixed `string` not assignable to `KycDocumentType` in submit route**
- **Found during:** Task 1 type-check
- **Issue:** `uploadedTypes.includes(t)` where `t` is `string` but `includes` expected `KycDocumentType`
- **Fix:** Cast `uploadedTypes` element as `string` via `.map(d => d.document_type as string)`
- **Files modified:** `apps/web/src/app/api/kyc/submit/route.ts`
- **Commit:** `d3eff1f`

## Issues Encountered

- `pnpm build` failed on first run with `ENOENT: no such file or directory, open '..._not-found\page.js.nft.json'` — this is a known Next.js 14 Windows filesystem race condition during `collect-build-traces`. Second run succeeded cleanly (27/27 pages, 1 task successful).

## Self-Check: PASSED

All created files confirmed present. Both task commits verified in git log.

| Check | Result |
|-------|--------|
| `apps/web/src/app/api/kyc/upload-document/route.ts` | FOUND |
| `apps/web/src/app/api/kyc/status/route.ts` | FOUND |
| `apps/web/src/app/api/kyc/submit/route.ts` | FOUND |
| `apps/web/src/app/freelancer/kyc/page.tsx` | FOUND |
| `apps/web/src/components/freelancer/KycWizard.tsx` | FOUND |
| Commit `d3eff1f` (Task 1) | FOUND |
| Commit `a13e51b` (Task 2) | FOUND |
