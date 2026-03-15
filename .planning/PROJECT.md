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

### Active

- [ ] Migrate from Supabase to Drizzle ORM + Auth.js v5 + AWS RDS + AWS S3 (v2.0 milestone)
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
- OAuth social login — email/password sufficient for v1
- Multi-currency — platform is EUR-only
- Video calls / screen sharing — not a marketplace core feature
- AI-based matching — manual search and browse for v1

## Current Milestone: v2.0 Infrastructure Migration

**Goal:** Replace all Supabase dependencies (Auth, Storage, DB client, RLS) with Drizzle ORM + Auth.js v5 + AWS RDS PostgreSQL + AWS S3 — zero Supabase code remaining.

**Target features:**
- Drizzle ORM schema mirroring all 12 tables with type-safe TypeScript inference
- Auth.js v5 with Credentials + Google OAuth providers (database sessions)
- AWS S3 storage (public assets via CloudFront, private KYC docs via presigned URLs)
- Application-layer authorization replacing RLS policies
- AWS RDS PostgreSQL hosting (same VPC as ECS Fargate)
- Full cleanup of Supabase packages and documentation alignment

## Context

Replacing the existing WordPress/Freeio template at freelancehub.bdch-services.com. Built from scratch with Next.js.

**Architecture reality (post-v2.0):** Drizzle ORM for type-safe database access, Auth.js v5 for authentication, AWS S3 for file storage, AWS RDS PostgreSQL for database hosting. No Supabase dependencies.

**Architecture gap (pre-v2.0):** PROJECT.md claimed Auth.js v5 + Prisma + AWS S3, but actual implementation used Supabase Auth, Supabase Storage (3 buckets), Supabase JS client (30+ routes), and 45+ RLS policies. v2.0 milestone corrects this.

**Payment models:**
- Per-project: escrow → milestone release (Stripe PaymentIntent, manual capture)
- Hourly: weekly timesheet → auto-charge after 48h approval window
- Monthly salary: Stripe Subscription, 30-day cancellation notice, pro-rata billing

**KYC trust model:** Unverified freelancers can browse but cannot apply, message employers, or appear in employer search results. This creates a high-trust signal for every application a company receives.

## Constraints

- **Tech Stack**: Next.js 14 App Router + NestJS 10 API + AWS RDS PostgreSQL + Drizzle ORM — updated for v2.0
- **Deployment**: AWS-native (ECS Fargate) — no Vercel, no multi-cloud
- **CI/CD**: GitHub Actions exclusively
- **Database access**: Drizzle ORM with direct PostgreSQL connection (pg.Pool)
- **Auth**: Auth.js v5 with Drizzle adapter (database sessions, not JWT)
- **Storage**: AWS S3 (public bucket via CloudFront, private bucket via presigned URLs)
- **Currency**: EUR only — eliminates multi-currency complexity
- **Timeline**: ~26 weeks solo / ~17 weeks 2-person team (per PRD v2.0)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Drizzle ORM over Prisma | 7KB bundle vs 1.6MB; TypeScript-native types via $inferSelect (no codegen); better NestJS integration; pg.Pool wrapping | — Pending |
| Auth.js v5 over Supabase Auth | Decouples from Supabase; stores sessions in PostgreSQL; first-party Drizzle adapter | — Pending |
| AWS RDS over Aurora/Neon | Same VPC as ECS = zero egress; simpler pricing; battle-tested at scale | — Pending |
| AWS S3 over Supabase Storage | Native AWS integration; CloudFront CDN for public assets; presigned URLs for private KYC docs | — Pending |
| App-layer auth over RLS | RLS policies use Supabase-specific auth.uid(); explicit guards are portable and testable | — Pending |
| NestJS over Next.js API routes | "Separately deployable" constraint requires backend as independent service | — Pending |
| Stripe Connect Express over Custom | Faster freelancer onboarding; Stripe handles partial KYC; revisit at scale | — Pending |
| Meilisearch over Algolia/OpenSearch | PRD specified; self-hosted on ECS satisfies AWS-native constraint; full Arabic search support | — Pending |
| ECS Fargate over Lambda | SSR requires persistent process; Lambda cold starts unacceptable for mobile-first UX | — Pending |
| Terraform over AWS CDK | Multi-env management with Terragrunt; larger ecosystem; no CloudFormation stack limits | — Pending |

---
*Last updated: 2026-03-15 after v2.0 milestone initialization*
