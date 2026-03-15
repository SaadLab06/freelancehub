# FreelanceHub — Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-14)

**Core value:** French businesses can reliably hire KYC-verified Maghreb freelancers — every applicant is identity-verified.
**Current focus:** Phase 4 — Application Workflow (apply, Kanban dashboard, screening questions)

---

## Current Status

**Milestone:** M1 — MVP Build
**Phase:** 3 of 8 — Complete
**Current Plan:** 03-06 (complete) — Phase 3 done, advancing to Phase 4
**Overall progress:** ████████████ 56%

---

## Phase Summary

| # | Phase | Goal | Status |
|---|-------|------|--------|
| 1 | Foundation | Auth, company/freelancer profiles, monorepo setup | ● Complete |
| 2 | KYC System | Document upload, admin review queue, verification gates | ● Complete |
| 3 | Job Listings & Search | Job posting (3 types), Meilisearch, browse/filter | ● Complete |
| 4 | Application Workflow | Apply, Kanban dashboard, screening questions, analytics | ○ Pending |
| 5 | Contracts & Payments | Stripe Connect, escrow, milestones, hourly, salary billing | ○ Pending |
| 6 | Messaging & Reviews | In-app messaging, bidirectional reviews, ratings | ○ Pending |
| 7 | Admin & CRM | Admin dashboard, KYC queue, Bitrix24 sync, disputes | ○ Pending |
| 8 | SEO & i18n | SSR optimization, Google for Jobs, French/Arabic/English | ○ Pending |

---

## Decisions Log

| Date | Phase-Plan | Decision |
|------|------------|----------|
| 2026-03-14 | 01-01 | Used next.config.mjs (not .ts) — Next.js 14 requires .js/.mjs config |
| 2026-03-14 | 01-01 | Added packageManager field to root package.json — required by Turborepo 2.x |
| 2026-03-14 | 01-01 | packages/database exports stub that throws until Supabase env vars set in Plan 02 |
| 2026-03-14 | 01-01 | DM Sans via Google Fonts @import in globals.css (not next/font — deferred optimization) |
| 2026-03-14 | 01-02 | Used @supabase/ssr for Next.js App Router SSR cookie-based session handling |
| 2026-03-14 | 01-02 | Avatars bucket public for reads — profile images meant to be publicly accessible via CDN |
| 2026-03-14 | 01-02 | Auth trigger defaults role to freelancer — most signups will be freelancers, role set via raw_user_meta_data |
| 2026-03-14 | 01-03 | remember-me uses client-side fh_remember cookie (7d/30d) — Supabase session length set in dashboard, cookie communicates preference |
| 2026-03-14 | 01-03 | ResetPasswordForm dual-mode via prop — single component handles request and confirm flows |
| 2026-03-14 | 01-04 | Company name hidden on /companies/[slug] — semi-anonymous by design to prevent off-platform hiring |
| 2026-03-14 | 01-04 | Company logo stored at {user_id}/company-logo.{ext} in avatars bucket via admin client server-side upload |
| 2026-03-14 | 01-05 | Country hardcoded to Algeria (non-editable) — FreelanceHub Phase 1 serves Algerian freelancers only |
| 2026-03-14 | 01-05 | FREE-02 (portfolio media) deferred to Phase 3 — form and public profile show deferral note |
| 2026-03-14 | 01-05 | Avatar stored at {user_id}/avatar.{ext} in avatars bucket, existing file removed before re-upload |
| 2026-03-14 | 01-05 | Supabase query type inference broken — explicit type casts used as workaround throughout server components |
| 2026-03-14 | 01-06 | Human verification approved — all Phase 1 auth flows, file uploads, route protection, and design confirmed working |
| 2026-03-14 | 02-01 | KYC-06 and KYC-07 (expiry/renewal) explicitly NOT implemented — KYC is permanent verification per user decision |
| 2026-03-14 | 02-01 | kyc_submissions uses UNIQUE(freelancer_id) — resubmissions update same record, not create new rows |
| 2026-03-14 | 02-01 | kyc-documents storage bucket is private (public:false) — documents never publicly accessible unlike avatars |
| 2026-03-14 | 02-01 | KycAdminChecklistItem is TypeScript union type not enforced in SQL — flexibility for admin tooling |
| 2026-03-14 | 02-02 | Auto-save on file select — upload immediately on onChange, no explicit save button, step advances on success |
| 2026-03-14 | 02-02 | Wizard resume from initialDocuments prop — no localStorage, server-fetched state passed to client component |
| 2026-03-14 | 02-02 | Dashboard KYC card is inline in dashboard/page.tsx — will be extracted to KycStatusCard.tsx in Plan 02-04 |
| 2026-03-14 | 02-03 | Untyped admin client (no Database generic) bypasses Supabase Update type inference returning never |
| 2026-03-14 | 02-03 | Admin redirects to /admin/kyc when visiting /company/* or /freelancer/* — role-aware cross-path redirects |
| 2026-03-14 | 02-04 | Resend SDK with graceful RESEND_API_KEY fallback — email send skipped with console.warn when key not set |
| 2026-03-14 | 02-04 | KYC gate uses browse-freely approach — subtle amber banner + disabled apply button, no modal/session-blocking per user decision |
| 2026-03-14 | 02-04 | KycStatusCard extracted from inline dashboard/page.tsx to standalone component with submission + documents props |
| 2026-03-14 | 02-05 | Build and type-check pass with zero errors — KYC system is production-ready from compilation standpoint |
| 2026-03-14 | 02-05 | All 10 KYC route directories confirmed present before human sign-off checkpoint |
| 2026-03-14 | 02-05 | Human sign-off approved — Phase 2 KYC System complete, Phase 3 Job Listings ready to begin |
| 2026-03-15 | 03-01 | milestones typed as { title: string; amount: number }[] in JSONB — structured for Phase 5 milestone payments |
| 2026-03-15 | 03-01 | Portfolio storage bucket public:true — portfolio content is publicly visible on freelancer profiles |
| 2026-03-15 | 03-01 | RLS for portfolio_attachments uses JOIN to portfolio_projects — no direct user_id on attachments table |
| 2026-03-15 | 03-02 | Single scrollable JobForm (not wizard) with inline type-selector cards adapting fields dynamically |
| 2026-03-15 | 03-02 | Screening questions updated via delete-existing + re-insert on PUT — simpler than diffing |
| 2026-03-15 | 03-02 | Duplicate feature included — creates copy as draft, switches to Drafts tab on success |
| 2026-03-15 | 03-03 | File upload uses admin client for storage — consistent with avatar/logo upload patterns |
| 2026-03-15 | 03-03 | Storage path: {user_id}/{project_id}/{timestamp}-{filename} — prevents collisions, enables folder cleanup |
| 2026-03-15 | 03-03 | PortfolioGallery returns null on empty projects — no placeholder on public profiles |
| 2026-03-15 | 03-04 | company_profiles joined via !inner in Supabase — ensures only jobs with a valid company are returned |
| 2026-03-15 | 03-04 | JobDetail shared component used in inline expand and full detail page — avoids duplication |
| 2026-03-15 | 03-04 | JobPosting JSON-LD built from server-only data via JSON.stringify — standard Next.js pattern for structured data |
| 2026-03-15 | 03-04 | Bookmark toggle checks for existing row then inserts/deletes — clean toggle without UPSERT |
| 2026-03-15 | 03-05 | Meilisearch client exports null when env vars missing — allows build without Meilisearch running |
| 2026-03-15 | 03-05 | Search API falls back to Supabase ILIKE on title+description when Meilisearch not configured |
| 2026-03-15 | 03-05 | Job board dual-mode: search results when active, direct /api/jobs when idle (avoids empty results on fresh Meilisearch index) |
| 2026-03-15 | 03-06 | SRCH-03 enforced at API level: is_kyc_verified=true AND is_profile_complete=true always applied to freelancer search |
| 2026-03-15 | 03-06 | Skills filter uses @> array containment (AND match) — freelancer must have ALL requested skills |
| 2026-03-15 | 03-06 | Rating field returns null placeholder — wired in Phase 6 when reviews system ships |
| 2026-03-15 | 03-06 | portfolio_count fetched via separate .in() query — avoids complex subquery in main freelancer select |
| 2026-03-15 | 03-07 | Human sign-off approved — Phase 3 Job Listings & Search complete, Phase 4 Application Workflow ready to begin |

---

## Performance Metrics

| Phase-Plan | Duration | Tasks | Files |
|------------|----------|-------|-------|
| 01-01 | 22min | 2 | 21 |
| 01-02 | 6min | 2 | 10 |
| 01-03 | 14min | 2 | 17 |
| 01-04 | 15min | 2 | 7 |
| 01-05 | 8min | 2 | 7 |
| 01-06 | ~61min | 2 | 0 |
| 02-01 | 2min | 2 | 3 |
| 02-02 | 8min | 2 | 6 |
| 02-03 | 8min | 2 | 8 |
| 02-04 | 5min | 2 | 8 |
| 02-05 | 2min | 2 | 0 |
| 03-01 | 2min | 2 | 3 |
| 03-02 | 6min | 2 | 7 |
| 03-03 | 6min | 2 | 7 |
| 03-04 | 9min | 2 | 11 |
| 03-05 | 8min | 2 | 11 |
| 03-06 | 4min | 2 | 4 |
| 03-07 | ~4min | 2 | 0 |

## Next Step

Phase 3 complete (plans 01-06) — Job schema, job CRUD, portfolio, job board, Meilisearch search, and freelancer search all done. Continue with Phase 4 Application Workflow.

---

## Last Session

**Stopped at:** 03-07 complete — human sign-off approved, Phase 3 done, advancing to Phase 4
**Timestamp:** 2026-03-15T01:04:50Z

---
*State initialized: 2026-03-14*
*Last updated: 2026-03-15 (Phase 3 Plan 06 complete — Phase 3 done)*
