# FreelanceHub — Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-14)

**Core value:** French businesses can reliably hire KYC-verified Maghreb freelancers — every applicant is identity-verified.
**Current focus:** Phase 2 — KYC System (document upload, admin review, verification gates)

---

## Current Status

**Milestone:** M1 — MVP Build
**Phase:** 2 of 8 — In Progress (awaiting human verification)
**Current Plan:** 02-05 automated checks complete (Plan 5 of 5) — checkpoint: human verify
**Overall progress:** ███████░░░ 32%

---

## Phase Summary

| # | Phase | Goal | Status |
|---|-------|------|--------|
| 1 | Foundation | Auth, company/freelancer profiles, monorepo setup | ● Complete |
| 2 | KYC System | Document upload, admin review queue, verification gates | ◑ Awaiting Sign-off |
| 3 | Job Listings & Search | Job posting (3 types), Meilisearch, browse/filter | ○ Pending |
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
| 02-05 | 1min | 1 | 0 |

## Next Step

Awaiting human verification of complete KYC system (02-05 Task 2 checkpoint). Once approved, Phase 2 is complete — continue with Phase 3: Job Listings & Search.

---

## Last Session

**Stopped at:** Completed 02-05 automated checks, awaiting human verification (Task 2 checkpoint)
**Timestamp:** 2026-03-14T21:17:30Z

---
*State initialized: 2026-03-14*
*Last updated: 2026-03-14 (Phase 1 complete)*
