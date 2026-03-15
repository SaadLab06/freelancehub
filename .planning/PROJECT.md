# FreelanceHub

## What This Is

FreelanceHub is an employer-driven freelance marketplace that connects French businesses with KYC-verified freelance talent from the Maghreb region (Algeria, Morocco, Tunisia). Companies post job offers with defined budgets and payment structures; verified freelancers discover and apply. The platform is built by BDCH Services and operates exclusively in EUR, earning a flat 15% commission on all transactions.

## Core Value

French businesses can reliably hire verified, French-speaking Maghreb freelancers through a trust-first hiring flow — every applicant is identity-verified before they can apply to a single job.

## Requirements

### Validated

- ✓ Auth system (email/password, Google OAuth, session management) — M1 Phase 1
- ✓ Company profile management (SIRET, logo, public profile) — M1 Phase 1
- ✓ Freelancer profile management (skills, bio, avatar, availability) — M1 Phase 1
- ✓ KYC verification system (document upload, admin review, status gates) — M1 Phase 2
- ✓ Job posting (3 types: fixed-price, hourly, monthly salary) — M1 Phase 3
- ✓ Full-text job search (Meilisearch + ILIKE fallback) — M1 Phase 3
- ✓ Freelancer search (verified-only, skills filter) — M1 Phase 3
- ✓ Portfolio system (project-based with images/PDFs/links) — M1 Phase 3
- ✓ Job bookmarks — M1 Phase 3
- ✓ Hybrid architecture: Drizzle ORM for data access + AWS S3 for storage, retaining Supabase Auth/RLS/Realtime/PostgreSQL (v2.0 milestone)

### Active

- [ ] Application & hiring workflow with Kanban-style dashboard
- [ ] Contract & order management (per-project milestones, hourly timesheets, salary billing cycles)
- [ ] Stripe Connect payments with 15% platform commission
- [ ] Messaging system (between employer and freelancer post-application)
- [ ] Review & rating system (bidirectional post-contract)
- [ ] Admin dashboard (KYC review, dispute management, commission reporting)
- [ ] Bitrix24 CRM integration for deal tracking
- [ ] Notifications system (in-app + email via Resend)
- [ ] SEO-optimized public pages (Google for Jobs structured data)
- [ ] Bilingual UI (French primary, Arabic RTL secondary, English tertiary)
- [ ] Mobile-first responsive design (70%+ Maghreb users on mobile)

### Out of Scope

- Real-time WebSocket chat (v1 uses SSE for notifications only) — deferred to Phase 2
- React Native mobile app — web-first for MVP, native app in Phase 2
- Multi-currency — platform is EUR-only
- Video calls / screen sharing — not a marketplace core feature
- AI-based matching — manual search and browse for v1

## Current Milestone: v2.0 Infrastructure Migration

**Goal:** Hybrid architecture — Drizzle ORM for type-safe data access, AWS S3 for file storage, while retaining Supabase Auth, RLS, Realtime, and PostgreSQL hosting.

**Target features:**
- Drizzle ORM schema mirroring all 12 tables with type-safe TypeScript inference (complete)
- Supabase Auth (email/password + Google OAuth, session managed via @supabase/ssr)
- AWS S3 storage (public assets via CloudFront CDN, private KYC docs via presigned URLs) (complete)
- Supabase RLS (defense-in-depth alongside Drizzle queries)
- Supabase-hosted PostgreSQL (Drizzle connects via pg.Pool)
- Full cleanup of dead migration code and documentation alignment

## Context

Replacing the existing WordPress/Freeio template at freelancehub.bdch-services.com. Built from scratch with Next.js.

**Architecture reality (post-v2.0):** Supabase Auth for authentication, Supabase-hosted PostgreSQL, Supabase RLS for defense-in-depth. Drizzle ORM for all data queries, AWS S3 for file storage (CloudFront CDN for public, presigned URLs for private).

**Architecture gap (pre-v2.0):** M1 implementation used Supabase Auth, Supabase Storage (3 buckets), Supabase JS client (30+ routes), and 45+ RLS policies. v2.0 replaced Supabase Storage with AWS S3 and all Supabase DB queries with Drizzle ORM, while retaining Supabase Auth, RLS, and PostgreSQL hosting.

**Payment models:**
- Per-project: escrow → milestone release (Stripe PaymentIntent, manual capture)
- Hourly: weekly timesheet → auto-charge after 48h approval window
- Monthly salary: Stripe Subscription, 30-day cancellation notice, pro-rata billing

**KYC trust model:** Unverified freelancers can browse but cannot apply, message employers, or appear in employer search results. This creates a high-trust signal for every application a company receives.

## Constraints

- **Tech Stack**: Next.js 14 App Router + Drizzle ORM + Supabase Auth/RLS/PostgreSQL + AWS S3
- **Deployment**: AWS-native (ECS Fargate) — no Vercel, no multi-cloud
- **CI/CD**: GitHub Actions exclusively
- **Database access**: Drizzle ORM with direct PostgreSQL connection (pg.Pool)
- **Auth**: Supabase Auth via @supabase/ssr (email/password + Google OAuth, cookie-based sessions)
- **Authorization**: Supabase RLS (defense-in-depth) + Drizzle query-level access patterns
- **Storage**: AWS S3 (public bucket via CloudFront, private bucket via presigned URLs)
- **Currency**: EUR only — eliminates multi-currency complexity
- **Timeline**: ~26 weeks solo / ~17 weeks 2-person team (per PRD v2.0)
- **NestJS**: Deferred to M1 Phase 4+ — current app uses Next.js API routes

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Drizzle ORM over Prisma | 7KB bundle vs 1.6MB; TypeScript-native types via $inferSelect (no codegen); better NestJS integration; pg.Pool wrapping | Adopted (v2.0 Phase 9) |
| Auth.js v5 over Supabase Auth | Decouples from Supabase; stores sessions in PostgreSQL; first-party Drizzle adapter | Dropped — keeping Supabase Auth (works well, no migration risk) |
| AWS RDS over Aurora/Neon | Same VPC as ECS = zero egress; simpler pricing; battle-tested at scale | Dropped — keeping Supabase-hosted PostgreSQL (simpler, no infra management) |
| AWS S3 over Supabase Storage | Native AWS integration; CloudFront CDN for public assets; presigned URLs for private KYC docs | Adopted (v2.0 Phase 11) |
| App-layer auth over RLS | RLS policies use Supabase-specific auth.uid(); explicit guards are portable and testable | Dropped — keeping RLS as defense-in-depth alongside Drizzle queries |
| NestJS over Next.js API routes | "Separately deployable" constraint requires backend as independent service | Deferred to M1 Phase 4+ |
| Stripe Connect Express over Custom | Faster freelancer onboarding; Stripe handles partial KYC; revisit at scale | — Pending |
| Meilisearch over Algolia/OpenSearch | PRD specified; self-hosted on ECS satisfies AWS-native constraint; full Arabic search support | — Pending |
| ECS Fargate over Lambda | SSR requires persistent process; Lambda cold starts unacceptable for mobile-first UX | — Pending |
| Terraform over AWS CDK | Multi-env management with Terragrunt; larger ecosystem; no CloudFormation stack limits | — Pending |

---
*Last updated: 2026-03-15 — hybrid architecture finalized (Drizzle ORM + Supabase Auth/RLS/Realtime + AWS S3). Auth.js, AWS RDS, and RLS removal plans dropped.*
