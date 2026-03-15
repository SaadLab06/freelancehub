---
phase: 03-job-listings-search
plan: "02"
subsystem: fullstack
tags: [api, react, nextjs, jobs, forms, dashboard, phase3]
dependency_graph:
  requires: [job_listings, screening_questions, company_profiles, skills]
  provides: [job-crud-api, job-creation-form, company-job-dashboard]
  affects: [03-03, 03-04, 03-05]
tech_stack:
  added: []
  patterns: [Server Component page wrapping Client Component, slug generation with random suffix, delete-and-reinsert for screening questions, soft-delete via status field, tab-based dashboard with per-tab data fetch]
key_files:
  created:
    - apps/web/src/app/api/company/jobs/route.ts
    - apps/web/src/app/api/company/jobs/[id]/route.ts
    - apps/web/src/components/jobs/JobForm.tsx
    - apps/web/src/components/jobs/CompanyJobDashboard.tsx
    - apps/web/src/app/company/jobs/page.tsx
    - apps/web/src/app/company/jobs/new/page.tsx
    - apps/web/src/app/company/jobs/[id]/edit/page.tsx
  modified: []
decisions:
  - "Single scrollable JobForm (not wizard) with inline type-selector cards adapting fields dynamically — per user decision from context"
  - "Screening questions updated via delete-existing + re-insert on PUT — simpler than diffing, as specified"
  - "Duplicate feature included — creates copy as draft, switches to Drafts tab on success"
  - "Draft->published transition sets published_at in PUT handler; already-published jobs just update fields"
  - "Close (DELETE) is soft-delete: status='closed', not a hard row deletion"
metrics:
  duration: "6min"
  completed_date: "2026-03-15"
  tasks_completed: 2
  files_modified: 7
---

# Phase 3 Plan 02: Job CRUD API + Creation Form + Company Dashboard — Summary

Full job management feature: 5 CRUD endpoints for all 3 job types (fixed-price, hourly, monthly salary), a single-page adaptive form with screening questions and preview, and a tabbed company dashboard with Active/Drafts/Closed views.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Create job CRUD API endpoints | 70ab75c | apps/web/src/app/api/company/jobs/route.ts, apps/web/src/app/api/company/jobs/[id]/route.ts |
| 2 | Build job creation form and company job dashboard | 7e00d96 | JobForm.tsx, CompanyJobDashboard.tsx, jobs/page.tsx, jobs/new/page.tsx, jobs/[id]/edit/page.tsx |

## What Was Built

### API Endpoints (`/api/company/jobs`)

Five endpoints with full auth (company role) and ownership checks:

- **POST** — Create job: title validation (3-100 chars), slug generation (`title-slug-xxxx`), conditional `published_at` on status='published', insert job + screening questions in sequence. Returns 201.
- **GET** (list) — Company's own jobs with `?status=active|draft|closed` filter. Returns `screening_questions_count` alongside each job. Maps 'active' query param to 'published' DB status.
- **GET** (single) — Fetches one job with full `screening_questions` array. Ownership enforced.
- **PUT** — Partial update with draft→published transition support. Screening questions: delete existing + re-insert all. Returns updated job.
- **DELETE** — Soft-close: sets `status='closed'`, `updated_at=now()`. Returns 200.

### JobForm Component (`components/jobs/JobForm.tsx`)

Client Component (~480 lines):

- **Type selector**: 3 card buttons (Fixed Price / Hourly / Monthly Salary) that toggle type-specific field sections
- **Common fields**: title, description (textarea), skills autocomplete (reuses `/api/skills` pattern from FreelancerProfileForm), country (non-editable, defaulted to Algeria)
- **Fixed-price section**: budget_amount, deadline (date), milestones editor (add/remove rows with title + amount)
- **Hourly section**: hourly_rate_min/max (range pair), hours_per_week, estimated_duration
- **Monthly salary section**: monthly_rate, contract_duration, trial_period_days
- **Screening questions**: add/remove up to 5 questions; per-question type selector (free_text / yes_no / multiple_choice); multiple_choice triggers inline options editor
- **Preview step**: full read-only rendered job view with "Back to Edit" — shows all fields as freelancers would see them
- **Submit buttons**: "Save as Draft" + "Publish Job" (or "Save Changes" when editing published)
- **Edit mode**: pre-populates all fields from `initialJob` prop including existing screening questions

### CompanyJobDashboard Component (`components/jobs/CompanyJobDashboard.tsx`)

Client Component:

- Three tabs: Active / Drafts / Closed — each triggers separate API fetch with status filter
- Per-job row: title, type badge (Fixed Price / Hourly / Monthly in color-coded pill), creation date, screening question count, compensation summary
- Action buttons: Edit (links to `/company/jobs/[id]/edit`), Duplicate (copies to draft, switches to Drafts tab), Close (active jobs, confirms before closing), Publish (draft jobs)
- Empty states per tab with "Post a Job" CTA on Active and Drafts
- Loading spinner and error retry on fetch failures

### Page Routes

- `/company/jobs` — Server Component: auth gate + profile-complete check, renders dashboard with "Post a Job" button
- `/company/jobs/new` — Server Component: auth gate, renders `JobForm mode="create"`
- `/company/jobs/[id]/edit` — Server Component: fetches job with screening_questions, passes to `JobForm mode="edit"`, returns 404 if job not found or not owned

## Verification

- `pnpm type-check` passed (zero errors)
- `pnpm build` passed — all 7 new routes compiled: `/company/jobs`, `/company/jobs/[id]/edit`, `/company/jobs/new`, `/api/company/jobs`, `/api/company/jobs/[id]`

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check: PASSED

Files confirmed present:
- `apps/web/src/app/api/company/jobs/route.ts` — FOUND
- `apps/web/src/app/api/company/jobs/[id]/route.ts` — FOUND
- `apps/web/src/components/jobs/JobForm.tsx` — FOUND
- `apps/web/src/components/jobs/CompanyJobDashboard.tsx` — FOUND
- `apps/web/src/app/company/jobs/page.tsx` — FOUND
- `apps/web/src/app/company/jobs/new/page.tsx` — FOUND
- `apps/web/src/app/company/jobs/[id]/edit/page.tsx` — FOUND

Commits confirmed:
- 70ab75c — FOUND
- 7e00d96 — FOUND
