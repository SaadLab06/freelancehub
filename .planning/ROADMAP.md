# FreelanceHub — Roadmap

## Milestones

- [x] **M1 — MVP Core** - Phases 1-3 complete, Phases 4-8 paused
- [ ] **v2.0 — Infrastructure Migration** - Phases 9-15 (in progress)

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

**Milestone Goal:** Replace all Supabase dependencies with Drizzle ORM + Auth.js v5 + AWS RDS PostgreSQL + AWS S3. Zero Supabase code remaining.

- [x] **Phase 9: Drizzle Schema & Database Package** - Rewrite packages/database with Drizzle ORM schema and type-safe exports
- [x] **Phase 10: API Route Migration** - Convert all 30+ API routes from Supabase client to Drizzle queries (completed 2026-03-15)
- [x] **Phase 11: Storage Migration** - Replace Supabase Storage with AWS S3 (CloudFront public, presigned private) (completed 2026-03-15)
- [ ] **Phase 12: Auth Migration** - Replace Supabase Auth with Auth.js v5 (Credentials + Google OAuth, DB sessions)
- [ ] **Phase 13: Authorization Layer** - Remove RLS policies, implement app-layer authorization guards
- [ ] **Phase 14: Database Hosting** - Migrate from Supabase PostgreSQL to AWS RDS in same VPC as ECS
- [ ] **Phase 15: Cleanup & Documentation** - Remove all Supabase imports, align docs to post-migration architecture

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

### Phase 12: Auth Migration
**Goal**: Auth.js v5 handles all authentication flows with database sessions stored in PostgreSQL via Drizzle adapter
**Depends on**: Phase 10
**Requirements**: AUTM-01, AUTM-02, AUTM-03, AUTM-04, AUTM-05, AUTM-06
**Success Criteria** (what must be TRUE):
  1. User can sign up and log in with email/password (bcrypt-hashed) through Auth.js v5
  2. User can log in with Google OAuth and a session is automatically created
  3. Sessions are persisted in PostgreSQL (visible in sessions table) and survive browser restarts
  4. Signup correctly assigns company or freelancer role and creates the corresponding profile record
  5. Password reset flow works end-to-end via verification token + Resend email
**Plans**: TBD

### Phase 13: Authorization Layer
**Goal**: Application-layer authorization replaces all PostgreSQL RLS policies with explicit, testable guards
**Depends on**: Phase 12
**Requirements**: ATHZ-01, ATHZ-02, ATHZ-03
**Success Criteria** (what must be TRUE):
  1. All 45+ RLS policies are removed from the PostgreSQL schema (no active policies remain)
  2. Authorization helper functions enforce authentication, role checks, and ownership checks
  3. Every API route uses explicit authorization guards before data access
  4. Unauthorized requests return proper 401/403 responses (not database errors)
**Plans**: TBD

### Phase 14: Database Hosting
**Goal**: Database runs on AWS RDS PostgreSQL with Drizzle Kit managing all schema migrations
**Depends on**: Phase 13
**Requirements**: HOST-01, HOST-02
**Success Criteria** (what must be TRUE):
  1. Application connects to AWS RDS PostgreSQL instance (not Supabase-hosted PostgreSQL)
  2. Drizzle Kit generates and applies schema migrations (no Supabase CLI migration commands)
  3. RDS instance is in the same VPC as the ECS Fargate deployment target
**Plans**: TBD

### Phase 15: Cleanup & Documentation
**Goal**: Zero Supabase code remains in the codebase and all documentation reflects the post-migration architecture
**Depends on**: Phase 14
**Requirements**: CLNP-01, CLNP-02, CLNP-03
**Success Criteria** (what must be TRUE):
  1. Zero imports of `@supabase/ssr` or `@supabase/supabase-js` exist anywhere in the codebase
  2. `pnpm build` succeeds with no Supabase packages in node_modules
  3. PROJECT.md and CLAUDE.md accurately describe the Drizzle + Auth.js + AWS RDS + S3 architecture
  4. No Supabase environment variables are referenced in application code
**Plans**: TBD

## Progress

**Execution Order:** 9 -> 10 -> 11 -> 12 -> 13 -> 14 -> 15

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
| 9. Drizzle Schema & Database Package | 4/4 | Complete    | 2026-03-15 | 2026-03-15 |
| 10. API Route Migration | 4/4 | Complete    | 2026-03-15 | - |
| 11. Storage Migration | 2/2 | Complete    | 2026-03-15 | - |
| 12. Auth Migration | v2.0 | 0/? | Not started | - |
| 13. Authorization Layer | v2.0 | 0/? | Not started | - |
| 14. Database Hosting | v2.0 | 0/? | Not started | - |
| 15. Cleanup & Documentation | v2.0 | 0/? | Not started | - |

---
*Roadmap created: 2026-03-14*
*Last updated: 2026-03-15 — Phase 11 planned (2 plans, 2 waves: storage package, then route migration)*
