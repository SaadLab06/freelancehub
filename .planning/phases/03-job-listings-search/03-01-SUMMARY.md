---
phase: 03-job-listings-search
plan: "01"
subsystem: database
tags: [schema, migration, typescript, rls, supabase, phase3]
dependency_graph:
  requires: [company_profiles, freelancer_profiles]
  provides: [job_listings, screening_questions, job_bookmarks, portfolio_projects, portfolio_attachments]
  affects: [03-02, 03-03, 03-04, 03-05, 03-06]
tech_stack:
  added: [portfolio storage bucket]
  patterns: [TEXT CHECK constraints, JSONB for structured data, RLS compound policies via subqueries, updated_at trigger reuse]
key_files:
  created:
    - apps/web/src/lib/supabase/migrations/03-jobs-portfolio.sql
    - apps/web/src/lib/supabase/migrations/ (directory created)
  modified:
    - packages/database/src/types.ts
    - packages/database/src/index.ts
decisions:
  - "milestones typed as { title: string; amount: number }[] in JSONB column — structured enough for Phase 5 milestone payments"
  - "screening_questions.options typed as string[] | null — null for non-multiple-choice types, array for multiple_choice"
  - "Portfolio bucket public:true for images — portfolio content is meant to be publicly visible on freelancer profiles"
  - "RLS for portfolio_attachments uses JOIN to portfolio_projects to verify freelancer ownership — no direct user_id on attachments"
  - "Storage policies for portfolio use foldername(name)[1] pattern — files stored at {user_id}/... path"
metrics:
  duration: "2min"
  completed_date: "2026-03-15"
  tasks_completed: 2
  files_modified: 3
---

# Phase 3 Plan 01: Database Schema & TypeScript Types — Summary

SQL migration and TypeScript types for all Phase 3 entities: job listings (3 compensation types), screening questions, bookmarks, portfolio projects, and portfolio attachments with RLS and Meilisearch-ready indexing.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Create SQL migration for jobs, screening questions, bookmarks, and portfolio tables | b90cad4 | apps/web/src/lib/supabase/migrations/03-jobs-portfolio.sql |
| 2 | Add TypeScript types and Database interface entries for all new tables | 3666092 | packages/database/src/types.ts, packages/database/src/index.ts |

## What Was Built

### SQL Migration (`03-jobs-portfolio.sql`)

Five new tables:

1. **job_listings** — Core table supporting `fixed_price`, `hourly`, and `monthly_salary` job types. Type-specific fields are nullable columns (budget_amount/deadline/milestones for fixed-price; hourly_rate_min/max/hours_per_week/estimated_duration for hourly; monthly_rate/contract_duration/trial_period_days for monthly). Includes slug for SEO URLs, skills array, country field.

2. **screening_questions** — Per-job questions with `free_text`, `yes_no`, `multiple_choice` types. `options` JSONB stores the choices array for multiple_choice questions. `sort_order` controls display sequence.

3. **job_bookmarks** — Freelancer-to-job saves. UNIQUE(freelancer_id, job_id) prevents duplicate bookmarks. Cascades on job deletion.

4. **portfolio_projects** — Freelancer portfolio items with title, description, skills tagging, and sort_order. Application-level enforcement of max 20 per freelancer.

5. **portfolio_attachments** — Supports `image`, `pdf`, and `link` attachment types per project. `storage_path` for uploaded files, `url` for external links.

### RLS Policies

- **job_listings**: Public SELECT for published jobs; company owner full CRUD for own jobs (all statuses)
- **screening_questions**: Public SELECT for questions on published jobs; company owner full CRUD via JOIN to job_listings
- **job_bookmarks**: Freelancer own-record SELECT/INSERT/DELETE
- **portfolio_projects**: Public SELECT; freelancer own-record INSERT/UPDATE/DELETE
- **portfolio_attachments**: Public SELECT; freelancer INSERT/UPDATE/DELETE via JOIN to portfolio_projects

### Storage Bucket

`portfolio` bucket: public reads, authenticated uploads, 10MB limit, JPEG/PNG/WebP/GIF/PDF MIME types.

### Indexes

- `job_listings(company_id)` — company dashboard queries
- `job_listings(status, published_at DESC)` — job board listing (published, newest first)
- `job_listings(slug)` — SEO URL resolution
- `screening_questions(job_id, sort_order)` — ordered question fetch per job
- `job_bookmarks(freelancer_id)`, `job_bookmarks(job_id)` — bookmark lookups
- `portfolio_projects(freelancer_id, sort_order)` — ordered portfolio fetch

### TypeScript Types (`packages/database/src/types.ts`)

Four new enum types:
- `JobType`: `'fixed_price' | 'hourly' | 'monthly_salary'`
- `JobStatus`: `'draft' | 'published' | 'closed'`
- `ScreeningQuestionType`: `'free_text' | 'yes_no' | 'multiple_choice'`
- `PortfolioAttachmentType`: `'image' | 'pdf' | 'link'`

Five new interfaces: `JobListing`, `ScreeningQuestion`, `JobBookmark`, `PortfolioProject`, `PortfolioAttachment` — all added to `Database` interface with Row/Insert/Update variants. All exported from `@freelancehub/database`.

## Verification

- SQL migration file syntactically reviewed — all 5 tables, constraints, RLS policies, indexes, and storage bucket present
- `pnpm type-check` passed with zero errors
- All Phase 3 entity types importable from `@freelancehub/database`

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check: PASSED

Files confirmed present:
- `apps/web/src/lib/supabase/migrations/03-jobs-portfolio.sql` — FOUND
- `packages/database/src/types.ts` — FOUND (modified)
- `packages/database/src/index.ts` — FOUND (modified)

Commits confirmed:
- b90cad4 — FOUND
- 3666092 — FOUND
