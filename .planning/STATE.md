# FreelanceHub — Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-15)

**Core value:** French businesses can reliably hire KYC-verified Maghreb freelancers — every applicant is identity-verified.
**Current focus:** v2.0 Phase 12 — Finalize Hybrid Architecture (Drizzle + Supabase Auth + S3)

---

## Current Status

**Milestone:** v2.0 — Infrastructure Migration
**Phase:** 12 of 12 (Finalize Hybrid Architecture)
**Current Plan:** 12-02 complete (2/2 plans done — Phase 12 COMPLETE)
**Overall progress:** ████████████████████ 100% (M1 18/18 plans, v2.0 Phases 9-12 complete — hybrid architecture finalized)
**Last activity:** 2026-03-15 — Executed 12-02: Removed stale Auth.js migration comments, documented Meilisearch intentional Supabase usage, verified clean build.

---

## Phase Summary

| # | Phase | Goal | Status |
|---|-------|------|--------|
| 1 | Foundation | Auth, company/freelancer profiles, monorepo setup | Complete |
| 2 | KYC System | Document upload, admin review queue, verification gates | Complete |
| 3 | Job Listings & Search | Job posting (3 types), Meilisearch, browse/filter | Complete |
| 4 | Application Workflow | Apply, Kanban dashboard, screening questions | Paused |
| 5 | Contracts & Payments | Stripe Connect, escrow, milestones, hourly, salary | Paused |
| 6 | Messaging & Reviews | In-app messaging, bidirectional reviews, ratings | Paused |
| 7 | Admin & CRM | Admin dashboard, KYC queue, Bitrix24 sync | Paused |
| 8 | SEO & i18n | SSR optimization, Google for Jobs, FR/AR/EN | Paused |
| 9 | Drizzle Schema | Drizzle ORM schema + packages/database rewrite | Complete |
| 10 | API Route Migration | Convert 30+ routes to Drizzle queries | Complete |
| 11 | Storage Migration | Supabase Storage to AWS S3 | Complete |
| ~~12~~ | ~~Auth Migration~~ | ~~Supabase Auth to Auth.js v5~~ | Dropped |
| ~~13~~ | ~~Authorization Layer~~ | ~~Remove RLS, add app-layer guards~~ | Dropped |
| ~~14~~ | ~~Database Hosting~~ | ~~Supabase DB to AWS RDS~~ | Dropped |
| 12 | Finalize Hybrid Architecture | Update docs, clean up dead migration code | Complete |

---

## Decisions Log

Recent decisions affecting current work (full log below):

- [12-02]: Supabase Auth is the permanent auth provider — session.ts comment updated to reflect this (no longer references Auth.js migration)
- [12-02]: fullReindex() Supabase client usage is intentional — nested select more ergonomic than Drizzle join for one-off admin operation (documented at call site)
- [12-01]: PROJECT.md and CLAUDE.md rewritten — hybrid architecture documented as final state (Drizzle ORM + Supabase Auth/RLS/PostgreSQL + AWS S3)
- [v2.0]: ARCHITECTURE PIVOT — Hybrid stack: Drizzle ORM + Supabase Auth/RLS/Realtime + AWS S3. Dropped Auth.js (Phase 12), RLS removal (Phase 13), AWS RDS (Phase 14). Supabase stays for auth, authorization, DB hosting, and future Realtime.
- [11-02]: Full S3 key stored as storage_path — new uploads store complete key (with prefix); existing Supabase records silently fail S3 delete (acceptable, files being decommissioned)
- [11-02]: portfolio/[id] delete uses storage_path directly as S3 key — upload route stores full key, no prefix prepending needed
- [11-01]: Lazy singleton S3Client via Proxy — env vars read at runtime not module load time, avoiding edge runtime failures
- [11-01]: deleteFiles silently ignores NoSuchKey/NotFound — matches previous Supabase storage.remove() silent-ignore behavior
- [11-01]: getPublicUrl is pure string construction (no API call) — CloudFront serves all public files
- [11-01]: packages/* glob in pnpm-workspace.yaml auto-detects packages/storage — no root package.json change needed
- [10-04]: getPortfolioProjectOwned returns null for both missing and unauthorized — prevents project id enumeration
- [10-04]: Storage adminClient retained with Phase 11 comment in 6 upload routes — explicit scope boundary
- [10-04]: meilisearch fullReindex() internal Supabase usage acceptable — only route handler required migration
- [10-03]: KYC submit route no longer needs admin client — Drizzle db has full table access (no RLS), updateKycSubmissionStatus works directly
- [10-03]: getKycQueue uses single LEFT JOIN (submissions + freelancer_profiles + users) replacing dual Supabase queries
- [10-03]: KycSubmissionWithFreelancer type moved to packages/database/src/queries/kyc.ts and re-exported from admin/kyc route
- [10-02]: generateSlug stays in company/jobs/route.ts — slug generation is application logic, not a query concern
- [10-02]: searchJobsFallback totalHits = hits.length — matches original Supabase fallback behavior (no count query)
- [10-02]: toggleBookmark accepts freelancerId (user.id) and resolves profile internally — keeps route handlers thin
- [10-01]: Auth helper keeps Supabase auth — getCurrentUser() wraps supabase.auth.getUser(), Supabase Auth is permanent
- [10-01]: searchFreelancers uses sql template literal for @> text[] containment — Drizzle arrayContains targets JSONB not text[]
- [10-01]: Query function pattern established: functionName(db, TypedInput) returning explicit interfaces, list queries return { data, total, hasMore }
- [09-04]: Connection test deferred to Phase 10 — pg.Pool client config correct, actual PostgreSQL query requires running instance
- [09-03]: KycAdminChecklistItem kept as string union — needed for Record<KycAdminChecklistItem, string> UI component pattern
- [09-03]: Drizzle numeric() returns string | null — consumer code uses parseFloat() at display/compute sites
- [09-03]: Removed Supabase Database generic from all client calls — transition to untyped Supabase client is correct for migration period
- [09-03]: Date utility functions accept Date | string | null — Drizzle timestamps return Date, Supabase returns string
- [09-01]: pgEnum for all role/status/type columns — compile-time safety over text with CHECK
- [09-01]: title length CHECK not in Drizzle schema — enforced at application layer in API routes
- [09-01]: users.id no defaultRandom() — PK provided by auth.users (Supabase), app-generated post-migration
- [09-02]: Named relations used for kycSubmissions dual FK to users — prevents Drizzle ambiguous relation error
- [09-02]: pg.Pool max:10 per container (5 containers x 10 = 50 total, safe for RDS t3.medium)
- [09-01]: reviewed_by FK has no onDelete — matches SQL migration, intentional (admin records preserved)
- [v2.0]: Drizzle ORM over Prisma — 7KB bundle, TS-native types, no codegen
- [v2.0]: ~~Auth.js v5 over Supabase Auth~~ REVERSED — keeping Supabase Auth (works well, no risk)
- [v2.0]: ~~AWS RDS over Aurora/Neon~~ REVERSED — keeping Supabase-hosted PostgreSQL
- [v2.0]: ~~App-layer auth over RLS~~ REVERSED — keeping RLS as defense-in-depth

<details>
<summary>Full M1 decisions log (Phases 1-3)</summary>

| Date | Phase-Plan | Decision |
|------|------------|----------|
| 2026-03-14 | 01-01 | Used next.config.mjs (not .ts) — Next.js 14 requires .js/.mjs config |
| 2026-03-14 | 01-01 | Added packageManager field to root package.json — required by Turborepo 2.x |
| 2026-03-14 | 01-01 | packages/database exports stub that throws until Supabase env vars set |
| 2026-03-14 | 01-01 | DM Sans via Google Fonts @import in globals.css |
| 2026-03-14 | 01-02 | Used @supabase/ssr for Next.js App Router SSR cookie-based sessions |
| 2026-03-14 | 01-02 | Avatars bucket public for reads |
| 2026-03-14 | 01-02 | Auth trigger defaults role to freelancer |
| 2026-03-14 | 01-03 | remember-me uses client-side fh_remember cookie (7d/30d) |
| 2026-03-14 | 01-03 | ResetPasswordForm dual-mode via prop |
| 2026-03-14 | 01-04 | Company name hidden on /companies/[slug] — semi-anonymous design |
| 2026-03-14 | 01-04 | Company logo stored at {user_id}/company-logo.{ext} in avatars bucket |
| 2026-03-14 | 01-05 | Country hardcoded to Algeria |
| 2026-03-14 | 01-05 | FREE-02 deferred to Phase 3 |
| 2026-03-14 | 01-05 | Avatar at {user_id}/avatar.{ext}, existing removed before re-upload |
| 2026-03-14 | 01-05 | Supabase query type inference broken — explicit casts as workaround |
| 2026-03-14 | 01-06 | Human verification approved — Phase 1 complete |
| 2026-03-14 | 02-01 | KYC-06/KYC-07 (expiry) NOT implemented — KYC is permanent |
| 2026-03-14 | 02-01 | kyc_submissions UNIQUE(freelancer_id) — resubmissions update same record |
| 2026-03-14 | 02-01 | kyc-documents bucket private (public:false) |
| 2026-03-14 | 02-02 | Auto-save on file select |
| 2026-03-14 | 02-02 | Wizard resume from initialDocuments prop |
| 2026-03-14 | 02-03 | Untyped admin client bypasses Supabase type inference bug |
| 2026-03-14 | 02-04 | Resend SDK with graceful fallback when API key not set |
| 2026-03-14 | 02-04 | KYC gate uses browse-freely approach (amber banner) |
| 2026-03-14 | 02-05 | Phase 2 human sign-off approved |
| 2026-03-15 | 03-01 | milestones typed as JSONB array for Phase 5 payments |
| 2026-03-15 | 03-01 | Portfolio storage bucket public:true |
| 2026-03-15 | 03-02 | Single scrollable JobForm with inline type-selector |
| 2026-03-15 | 03-02 | Screening questions via delete + re-insert on PUT |
| 2026-03-15 | 03-03 | File upload uses admin client for storage |
| 2026-03-15 | 03-03 | Storage path: {user_id}/{project_id}/{timestamp}-{filename} |
| 2026-03-15 | 03-04 | company_profiles joined via !inner in Supabase |
| 2026-03-15 | 03-04 | JobDetail shared component for inline expand + detail page |
| 2026-03-15 | 03-04 | Bookmark toggle via check + insert/delete |
| 2026-03-15 | 03-05 | Meilisearch client exports null when env vars missing |
| 2026-03-15 | 03-05 | Search falls back to ILIKE when Meilisearch not configured |
| 2026-03-15 | 03-06 | SRCH-03 enforced at API level: is_kyc_verified + is_profile_complete |
| 2026-03-15 | 03-06 | Skills filter uses @> array containment (AND match) |
| 2026-03-15 | 03-07 | Phase 3 human sign-off approved |

</details>

---

## Blockers/Concerns

None yet.

---

## Next Step

Phase 12 complete. v2.0 Infrastructure Migration milestone fully done. Hybrid architecture (Drizzle ORM + Supabase Auth/RLS + AWS S3) confirmed and documented.

---

## Last Session

**Stopped at:** Completed 12-02-PLAN.md — Phase 12 complete, v2.0 milestone done
**Timestamp:** 2026-03-15

---
*State initialized: 2026-03-14*
*Last updated: 2026-03-15 (Phase 12 complete — hybrid architecture finalized. Drizzle + Supabase Auth/RLS + S3. Source cleaned of stale migration comments. pnpm build passes cleanly.)*
