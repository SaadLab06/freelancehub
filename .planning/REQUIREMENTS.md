# Requirements: FreelanceHub — v2.0 Infrastructure Migration

**Defined:** 2026-03-15
**Core Value:** French businesses can reliably hire KYC-verified Maghreb freelancers — every applicant is identity-verified before they can apply.

## v2.0 Requirements

Requirements for infrastructure migration. Each maps to roadmap phases.

### Database Layer

- [x] **DBLR-01**: All 12 database tables are defined as Drizzle ORM schema with type-safe TypeScript inference
- [x] **DBLR-02**: All 30+ API routes use Drizzle queries instead of Supabase `.from().select()` calls
- [x] **DBLR-03**: Reusable query functions exist in `packages/database/src/queries/` for all major entities
- [x] **DBLR-04**: `packages/database` exports Drizzle-inferred types replacing manual TypeScript interfaces

### Storage

- [x] **STOR-01**: Public file uploads (avatars, logos, portfolio) use AWS S3 with CloudFront CDN URLs
- [x] **STOR-02**: Private file uploads (KYC documents) use AWS S3 with presigned URLs for admin access
- [x] **STOR-03**: All 5 upload API routes are converted from Supabase Storage to S3

### ~~Authentication~~ — Dropped (keeping Supabase Auth)

- ~~**AUTM-01**: Auth.js v5 handles email/password signup and login with bcrypt-hashed passwords~~
- ~~**AUTM-02**: Auth.js v5 handles Google OAuth login with automatic session creation~~
- ~~**AUTM-03**: Sessions are stored in PostgreSQL via Drizzle adapter (not JWT)~~
- ~~**AUTM-04**: Custom signup route handles registration with role assignment (company/freelancer)~~
- ~~**AUTM-05**: Password reset works via verification tokens + Resend email~~
- ~~**AUTM-06**: Middleware enforces role-based route protection without per-request DB queries~~

### ~~Authorization~~ — Dropped (keeping RLS)

- ~~**ATHZ-01**: All RLS policies are removed from PostgreSQL (45+ policies disabled)~~
- ~~**ATHZ-02**: Application-layer authorization helpers enforce auth, role, and ownership checks~~
- ~~**ATHZ-03**: Every API route uses explicit authorization guards (no RLS safety net)~~

### ~~Hosting~~ — Dropped (keeping Supabase PostgreSQL)

- ~~**HOST-01**: Database runs on AWS RDS PostgreSQL in same VPC as ECS Fargate~~
- ~~**HOST-02**: Drizzle Kit manages schema migrations (replacing Supabase CLI)~~

### Hybrid Finalization

- [x] **HYBR-01**: PROJECT.md and CLAUDE.md accurately describe the hybrid architecture (Drizzle ORM + Supabase Auth/RLS/Realtime + AWS S3)
- [x] **HYBR-02**: No dead migration-related code or stale TODO comments referencing Auth.js/RDS migration remain
- [x] **HYBR-03**: `pnpm build` passes cleanly with the hybrid dependency set

## Future Requirements

### v1 MVP Continuation (M1 Phases 4-8)

- **APPL-01 to APPL-06**: Application workflow (paused, resume after migration)
- **CONT-01 to CONT-04**: Contract management (paused)
- **PAY-01 to PAY-07**: Stripe Connect payments (paused)
- **MSG-01 to MSG-03**: Messaging system (paused)
- **REV-01 to REV-04**: Reviews & ratings (paused)
- **ADMN-01 to ADMN-05**: Admin dashboard (paused)
- **CRM-01 to CRM-03**: Bitrix24 CRM (paused)
- **NOTF-01 to NOTF-05**: Notifications (paused)
- **SEO-01 to SEO-02, I18N-01 to I18N-03**: SEO & i18n (paused)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Data migration scripts | Test data only — clean start on new DB |
| Supabase to RDS data transfer | Dropped — keeping Supabase PostgreSQL |
| NestJS backend setup | Deferred to M1 Phase 4+ (after migration) |
| Neon dev environment | Nice-to-have, not blocking migration |
| PgBouncer connection pooling | Not needed until >20 ECS containers |
| Terraform IaC for RDS | Dropped — keeping Supabase PostgreSQL |
| Auth.js v5 migration | Dropped — keeping Supabase Auth |
| RLS policy removal | Dropped — RLS stays as defense-in-depth |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| DBLR-01 | Phase 9, Plan 01 | Complete |
| DBLR-04 | Phase 9 | Complete |
| DBLR-02, DBLR-03 | Phase 10 | Pending |
| STOR-01, STOR-02, STOR-03 | Phase 11 | Pending |
| ~~AUTM-01 to AUTM-06~~ | ~~Phase 12~~ | Dropped |
| ~~ATHZ-01, ATHZ-02, ATHZ-03~~ | ~~Phase 13~~ | Dropped |
| ~~HOST-01, HOST-02~~ | ~~Phase 14~~ | Dropped |
| HYBR-01 | Phase 12, Plan 01 | Complete |
| HYBR-02, HYBR-03 | Phase 12, Plan 02 | Complete |

**Coverage:**
- v2.0 active requirements: 10 (4 DBLR + 3 STOR + 3 HYBR)
- Dropped requirements: 11 (6 AUTM + 3 ATHZ + 2 HOST)
- Mapped to phases: 10
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-15*
*Last updated: 2026-03-15 — Dropped AUTM/ATHZ/HOST requirements (hybrid architecture pivot). Added HYBR requirements.*
