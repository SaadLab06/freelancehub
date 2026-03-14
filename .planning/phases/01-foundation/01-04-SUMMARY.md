---
phase: 01-foundation
plan: 04
subsystem: api, ui
tags: [supabase-storage, logo-upload, company-profile, siret-validation, semi-anonymous, next-js, typescript]

# Dependency graph
requires:
  - phase: 01-02
    provides: "Supabase client helpers, company_profiles table with is_profile_complete/slug/logo_url, avatars Storage bucket, CompanyProfile TypeScript type"
  - phase: 01-03
    provides: "Button and Input shared UI components"

provides:
  - Company profile CRUD API (GET/PUT /api/company/profile) with SIRET 14-digit validation and slug auto-generation
  - Logo upload API (POST /api/company/logo-upload) using admin client for Supabase Storage upload to avatars bucket
  - Company dashboard page gated behind is_profile_complete — redirects to /company/profile if incomplete
  - Company profile completion form (CompanyProfileForm) with scrollable sections, completion indicator, SIRET validation, and logo file upload with live preview
  - Semi-anonymous public company profile at /companies/[slug] — shows verified badge, industry, job count, hire count — NO company name or contact info

affects:
  - 01-06 (build verification — company profile feature tested here)
  - 02 (KYC system — company profile data referenced)
  - 03 (job listings — company profiles linked to job postings)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Logo upload: admin client server-side upload to avatars bucket at {user_id}/company-logo.{ext} — removes stale file first then re-uploads with upsert:true"
    - "Supabase query type cast pattern: .single() as { data: T | null, error: unknown } — same as Plan 05, required due to broken type inference"
    - "Profile gate: Server Component checks is_profile_complete on load, redirect('/company/profile') if false"
    - "Slug generation: company_name.toLowerCase().replace non-alphanum with hyphens + first 8 chars of user_id for uniqueness"
    - "SIRET validation: /^\\d{14}$/ regex enforced both client-side (form) and server-side (API route)"

key-files:
  created:
    - apps/web/src/app/api/company/profile/route.ts
    - apps/web/src/app/api/company/logo-upload/route.ts
    - apps/web/src/app/company/dashboard/page.tsx
    - apps/web/src/app/company/profile/page.tsx
    - apps/web/src/app/companies/[slug]/page.tsx
  modified:
    - apps/web/src/components/company/CompanyProfileForm.tsx (replaced stub with full implementation)
    - packages/database/src/types.ts (Insert types made optional for DB-defaulted fields)

key-decisions:
  - "Company name NOT shown on public profile (/companies/[slug]) — semi-anonymous by design to prevent off-platform hiring; platform protection business rule"
  - "Logo stored at {user_id}/company-logo.{ext} in avatars bucket — admin client used server-side to avoid CORS issues with Supabase Storage"
  - "Slug generated deterministically from company_name + user_id suffix — never changes after first save (no slug update logic)"
  - "Profile completion gate checks is_profile_complete field — requires company_name + SIRET to be filled"
  - "CompanyPublicProfile inlined in companies/[slug]/page.tsx — no separate component file needed for plan scope"

patterns-established:
  - "Semi-anonymous public profile: show activity counts and industry, hide identifying info"
  - "Server-side file upload via admin client: bypasses RLS, returns CDN public URL to client"
  - "Profile gate pattern: Server Component checks completion status, redirects unauthenticated users via middleware, incomplete profiles to /[role]/profile"

requirements-completed: [COMP-01, COMP-02]

# Metrics
duration: 15min
completed: 2026-03-14
---

# Phase 1 Plan 04: Company Profile Summary

**Company profile form with Supabase Storage logo upload (COMP-01) and semi-anonymous public profile at /companies/[slug] hiding company identity to prevent off-platform hiring (COMP-02)**

## Performance

- **Duration:** ~15 min (including type fixes)
- **Started:** 2026-03-14T16:09:11Z
- **Completed:** 2026-03-14T16:24:00Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Company profile CRUD API validates SIRET (14 digits), auto-generates slug, upserts to company_profiles table
- Logo upload API accepts JPEG/PNG/WebP/GIF up to 5MB, uploads server-side via admin client to Supabase Storage avatars bucket at `{user_id}/company-logo.{ext}`
- Company dashboard shows job posting count and hire count — gated behind profile completion (redirects to /company/profile if is_profile_complete is false)
- CompanyProfileForm: scrollable single-page form with Required Information section (company_name, SIRET), Company Details section (industry dropdown, description textarea), Logo Upload section with live file preview and on-save upload flow
- Public profile at /companies/[slug] shows verified badge, industry, job/hire counts — company name, SIRET, contact info deliberately hidden

## Task Commits

Task 1 and 2 were committed as part of Plan 03/05 cross-plan sessions (previous execution):

1. **Task 1 (API routes + dashboard + profile page)** - `f1d8bd9` / `5c1b299` (feat)
2. **Task 2 (CompanyProfileForm full impl + public profile page)** - `5c1b299` / `b104158` (feat)

**Note:** Plan 04 files were committed across the 01-03/01-05 execution sessions. The CompanyProfileForm stub was in `f1d8bd9`, replaced with full implementation in `5c1b299`. The public company profile page was included in `b104158`.

## Files Created/Modified
- `apps/web/src/app/api/company/profile/route.ts` - GET/PUT profile CRUD with SIRET validation, slug generation, upsert
- `apps/web/src/app/api/company/logo-upload/route.ts` - POST file upload: validates MIME+size, admin client Storage upload, returns public CDN URL
- `apps/web/src/app/company/dashboard/page.tsx` - Server Component: profile gate redirect + job/hire count stats
- `apps/web/src/app/company/profile/page.tsx` - Server Component wrapper: fetches initial profile, renders CompanyProfileForm
- `apps/web/src/app/companies/[slug]/page.tsx` - Semi-anonymous public profile: verified badge, industry, activity counts, privacy notice
- `apps/web/src/components/company/CompanyProfileForm.tsx` - Full implementation (replaced stub): completion indicator, SIRET validation, logo file upload with preview
- `packages/database/src/types.ts` - Fixed Insert types: `job_postings_count` and `hires_count` optional (have DB defaults)

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/company/profile | Required | Fetch own company profile |
| PUT | /api/company/profile | Required | Upsert company profile, validates SIRET |
| POST | /api/company/logo-upload | Required | Upload logo file to Supabase Storage avatars bucket |

## Validation Rules

- `company_name`: required (non-empty string)
- `siret`: required, regex `/^\d{14}$/` — exactly 14 numeric digits
- Logo file MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- Logo file max size: 5MB (5 * 1024 * 1024 bytes)
- Logo Storage path: `{user_id}/company-logo.{ext}` (upsert: true)

## Public Profile Privacy Rules

The `/companies/[slug]` page intentionally omits:
- Company name
- SIRET number
- User email or contact information
- Any field that would allow off-platform contact

It shows only: logo, verified badge, industry, member year, description, job_postings_count, hires_count.

## Decisions Made
- Company name hidden on public profile — this is the core platform protection design: prevent off-platform hiring by keeping company identity discoverable only through FreelanceHub flows
- Slug never changes after first save — generated once from company_name + user_id, stable identifier for external links
- Logo upload uses server-side admin client — avoids CORS issues when uploading from Next.js API route to Supabase Storage; the avatars bucket RLS still controls read access
- Database Insert types updated to make DB-defaulted fields optional — `job_postings_count` and `hires_count` default to 0 in SQL schema, TypeScript types reflected this

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript type inference for Supabase query results returning `never`**
- **Found during:** Task 1 (type-check verification)
- **Issue:** Supabase client with `Database` generic returns `never` for `.from().select().single()` results in some contexts — same pattern as Plan 05
- **Fix:** Added explicit type casts `as { data: T | null, error: unknown }` on all `.single()` calls in Server Components and API routes for company and freelancer files
- **Files modified:** `apps/web/src/app/company/dashboard/page.tsx`, `apps/web/src/app/company/profile/page.tsx`, `apps/web/src/app/api/company/profile/route.ts`
- **Verification:** `pnpm type-check` exits 0 after fix
- **Committed in:** `5c1b299` (Task 1 commit)

**2. [Rule 1 - Bug] Fixed Insert type definition for company_profiles and freelancer_profiles**
- **Found during:** Task 1 (type-check — upsert parameter type error)
- **Issue:** `Insert` type for `company_profiles` required `job_postings_count` and `hires_count`, but upsert doesn't include them (they have DB defaults of 0)
- **Fix:** Updated `packages/database/src/types.ts` to make these fields optional in Insert type
- **Files modified:** `packages/database/src/types.ts`
- **Verification:** `pnpm type-check` exits 0 after fix
- **Committed in:** `5c1b299`

---

**Total deviations:** 2 auto-fixed (both Rule 1 - Bug fixes for TypeScript strict mode compliance)
**Impact on plan:** Both fixes required for type-check to pass. No behavior change, no scope creep.

## Issues Encountered
- Supabase query type inference was broken (same issue as Plan 05) — required explicit type casts throughout

## User Setup Required
None beyond what Plan 02 established. Logo uploads use the existing `avatars` bucket created in Plan 02's migration.

## Next Phase Readiness
- Company profile feature fully implemented: API, form UI, profile gate, and public profile
- Logo upload to Supabase Storage avatars bucket is working
- Plans 03 through 05 all complete — Plan 06 (build verification checkpoint) can proceed
- avatars bucket pattern established: `{userId}/company-logo.{ext}` for companies, `{userId}/avatar.{ext}` for freelancers

---
*Phase: 01-foundation*
*Completed: 2026-03-14*
