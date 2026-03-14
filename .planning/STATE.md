# FreelanceHub — Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-14)

**Core value:** French businesses can reliably hire KYC-verified Maghreb freelancers — every applicant is identity-verified.
**Current focus:** Phase 1 — Foundation (Auth + Profiles)

---

## Current Status

**Milestone:** M1 — MVP Build
**Phase:** 1 of 8 — In progress
**Current Plan:** 3 of 6 (Phase 1)
**Overall progress:** ░░░░░░░░░░ 4%

---

## Phase Summary

| # | Phase | Goal | Status |
|---|-------|------|--------|
| 1 | Foundation | Auth, company/freelancer profiles, monorepo setup | ◑ In Progress |
| 2 | KYC System | Document upload, admin review queue, verification gates | ○ Pending |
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

---

## Performance Metrics

| Phase-Plan | Duration | Tasks | Files |
|------------|----------|-------|-------|
| 01-01 | 22min | 2 | 21 |
| 01-02 | 6min | 2 | 10 |

---

## Next Step

Execute Plan 03: `01-03-PLAN.md` — Auth UI (login, register, password reset pages).

---

## Last Session

**Stopped at:** Completed 01-02-PLAN.md (Supabase auth & database schema)
**Timestamp:** 2026-03-14T16:04:00Z

---
*State initialized: 2026-03-14*
*Last updated: 2026-03-14*
