# FreelanceHub — Roadmap

## Milestones

- [x] **M1 — MVP Core** - Phases 1-3 complete, Phases 4-8 paused
- [ ] **v2.0 — Infrastructure Migration** - Phases 9-12 (hybrid: Drizzle + Supabase Auth + S3)

## Phases

<details>
<summary>M1 — MVP Core (Phases 1-8) — Phases 1-3 complete, 4-8 paused</summary>

### Phase 1: Foundation
**Goal:** Monorepo scaffold, auth system, and basic company/freelancer profiles
**Plans:** 6/6 complete

Plans:
- [x] 01-01: Turborepo monorepo scaffold + Next.js 14 app
- [x] 01-02: Supabase auth config, database schema, RLS policies
- [x] 01-03: Homepage + auth pages (signup, login, verify, reset)
- [x] 01-04: Company profile form + public profile
- [x] 01-05: Freelancer profile form + KYC-gated public profile
- [x] 01-06: Build verification + human sign-off

### Phase 2: KYC System
**Goal:** KYC document upload, admin review, verification gates
**Plans:** 5/5 complete

Plans:
- [x] 02-01: KYC database schema, private storage bucket, types
- [x] 02-02: Freelancer KYC upload wizard with auto-save
- [x] 02-03: Admin KYC review queue with document viewer
- [x] 02-04: KYC notifications, dashboard card, gate enforcement
- [x] 02-05: Build verification + human sign-off

### Phase 3: Job Listings & Search
**Goal:** Job posting (3 types), Meilisearch, browse/filter, portfolio
**Plans:** 7/7 complete

Plans:
- [x] 03-01: Database schema + types for jobs, portfolio, bookmarks
- [x] 03-02: Job creation form, CRUD APIs, company dashboard
- [x] 03-03: Freelancer portfolio system
- [x] 03-04: Public job board, detail page, JSON-LD, bookmarks
- [x] 03-05: Meilisearch integration, search API, filters
- [x] 03-06: Freelancer search page (verified-only)
- [x] 03-07: Build verification + human sign-off

### Phase 4-8: Paused
Phases 4 (Applications), 5 (Contracts & Payments), 6 (Messaging & Reviews), 7 (Admin & CRM), 8 (SEO & i18n) are paused until v2.0 migration completes.

</details>

## v2.0 — Infrastructure Migration

**Milestone Goal:** Hybrid architecture — Drizzle ORM for type-safe data access + AWS S3 for file storage, while retaining Supabase Auth, RLS, Realtime, and PostgreSQL hosting.

- [x] **Phase 9: Drizzle Schema & Database Package** - Rewrite packages/database with Drizzle ORM schema and type-safe exports
- [x] **Phase 10: API Route Migration** - Convert all 30+ API routes from Supabase client to Drizzle queries (completed 2026-03-15)
- [x] **Phase 11: Storage Migration** - Replace Supabase Storage with AWS S3 (CloudFront public, presigned private) (completed 2026-03-15)
- ~~Phase 12: Auth Migration~~ — Dropped (keeping Supabase Auth)
- ~~Phase 13: Authorization Layer~~ — Dropped (keeping RLS)
- ~~Phase 14: Database Hosting~~ — Dropped (keeping Supabase PostgreSQL)
- [x] **Phase 12: Finalize Hybrid Architecture** - Update docs, clean up dead migration code, verify hybrid stack consistency (completed 2026-03-15)

## Phase Details

### Phase 9: Drizzle Schema & Database Package
**Goal**: All database tables are defined in Drizzle ORM with type-safe TypeScript inference, and packages/database is the single source of truth for schema and types
**Depends on**: Phase 3 (last completed M1 phase)
**Requirements**: DBLR-01, DBLR-04
**Success Criteria** (what must be TRUE):
  1. All 12 database tables have Drizzle schema definitions that match the existing Supabase schema
  2. `packages/database` exports Drizzle-inferred types ($inferSelect/$inferInsert) for all entities
  3. A Drizzle client connects to PostgreSQL via pg.Pool and can execute a basic query
  4. Existing manual TypeScript interfaces in the codebase are replaced by Drizzle-inferred types
**Plans**:
  - [x] 09-01: Install Drizzle ORM deps + define all 12 table schemas (7 schema files)
  - [x] 09-02: Drizzle relations, pg.Pool client, drizzle-kit config
  - [x] 09-03: Replace manual TS interfaces with Drizzle-inferred types, update all imports
  - [x] 09-04: Build verification + human sign-off

### Phase 10: API Route Migration
**Goal**: Every API route uses Drizzle query functions instead of Supabase `.from().select()` calls
**Depends on**: Phase 9
**Requirements**: DBLR-02, DBLR-03
**Success Criteria** (what must be TRUE):
  1. All 30+ API routes execute queries through Drizzle ORM (zero Supabase `.from()` calls remain)
  2. Reusable query functions exist in `packages/database/src/queries/` for users, companies, freelancers, jobs, KYC, portfolio, and bookmarks
  3. Query functions are imported and used by route handlers (not inline raw SQL)
  4. All existing API behavior is preserved (same request/response contracts)
**Plans**: 4 plans
  - [ ] 10-01-PLAN.md — Auth helper, query infrastructure, profiles + skills + freelancer search migration
  - [ ] 10-02-PLAN.md — Jobs domain query functions + all job route migrations
  - [ ] 10-03-PLAN.md — KYC + admin + notifications query functions + route migrations
  - [ ] 10-04-PLAN.md — Portfolio query functions + portfolio/upload/admin routes + final verification

### Phase 11: Storage Migration
**Goal**: All file uploads and downloads use AWS S3 instead of Supabase Storage
**Depends on**: Phase 10
**Requirements**: STOR-01, STOR-02, STOR-03
**Success Criteria** (what must be TRUE):
  1. Public file uploads (avatars, logos, portfolio images) are stored in S3 and served via CloudFront CDN URLs
  2. Private file uploads (KYC documents) are stored in S3 and accessible only via time-limited presigned URLs
  3. All 5 upload API routes (avatar, logo, KYC docs, portfolio files) use the S3 SDK instead of Supabase Storage
  4. Existing uploaded files are accessible through the new URL scheme
**Plans**: 2 plans
  - [ ] 11-01-PLAN.md — Create @freelancehub/storage package with S3 client, upload, delete, presign, URL helpers
  - [ ] 11-02-PLAN.md — Migrate all 6 storage routes from Supabase Storage to @freelancehub/storage

### ~~Phase 12-14: Dropped~~
Auth Migration (12), Authorization Layer (13), and Database Hosting (14) were dropped on 2026-03-15. Decision: keep Supabase Auth + RLS + PostgreSQL hosting. Rationale: Supabase Auth works well, RLS provides defense-in-depth alongside Drizzle queries, and Supabase-hosted PostgreSQL avoids unnecessary infrastructure complexity. Supabase Realtime remains available for future chat/notification features.

### Phase 12: Finalize Hybrid Architecture
**Goal**: Documentation and codebase reflect the Drizzle + Supabase Auth + S3 hybrid architecture accurately
**Depends on**: Phase 11
**Requirements**: HYBR-01, HYBR-02, HYBR-03
**Success Criteria** (what must be TRUE):
  1. PROJECT.md and CLAUDE.md accurately describe the hybrid architecture (Drizzle ORM + Supabase Auth/RLS/Realtime + AWS S3)
  2. No dead migration-related code or stale TODO comments referencing Auth.js/RDS migration remain
  3. `pnpm build` passes cleanly with the hybrid dependency set
**Plans**: 2 plans

Plans:
- [x] 12-01-PLAN.md — Update PROJECT.md and CLAUDE.md for hybrid architecture
- [ ] 12-02-PLAN.md — Clean stale migration comments + verify build

## Progress

**Execution Order:** 9 -> 10 -> 11 -> 12 (Finalize)

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation | M1 | 6/6 | Complete | 2026-03-14 |
| 2. KYC System | M1 | 5/5 | Complete | 2026-03-14 |
| 3. Job Listings & Search | M1 | 7/7 | Complete | 2026-03-15 |
| 4. Application Workflow | M1 | 0/? | Paused | - |
| 5. Contracts & Payments | M1 | 0/? | Paused | - |
| 6. Messaging & Reviews | M1 | 0/? | Paused | - |
| 7. Admin & CRM | M1 | 0/? | Paused | - |
| 8. SEO & i18n | M1 | 0/? | Paused | - |
| 9. Drizzle Schema & Database Package | 4/4 | Complete | 2026-03-15 | 2026-03-15 |
| 10. API Route Migration | 4/4 | Complete | 2026-03-15 | - |
| 11. Storage Migration | 2/2 | Complete | 2026-03-15 | - |
| ~~12. Auth Migration~~ | v2.0 | - | Dropped | 2026-03-15 |
| ~~13. Authorization Layer~~ | v2.0 | - | Dropped | 2026-03-15 |
| ~~14. Database Hosting~~ | v2.0 | - | Dropped | 2026-03-15 |
| 12. Finalize Hybrid Architecture | 2/2 | Complete    | 2026-03-15 | - |

---
*Roadmap created: 2026-03-14*
*Last updated: 2026-03-15 — Dropped phases 12-14 (Auth.js, RLS removal, RDS). Hybrid architecture: Drizzle + Supabase Auth/RLS + S3. Renumbered Phase 15 → Phase 12 (Finalize).*
