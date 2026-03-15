# FreelanceHub — Roadmap

**Project:** FreelanceHub
**Milestone:** M1 — MVP
**Total phases:** 8
**Requirements covered:** 58 / 58 ✓

---

## Phase 1: Foundation
**Goal:** Monorepo scaffold, auth system, and basic company/freelancer profiles — users can register, log in, and have a profile.

**Requirements:** AUTH-01 to AUTH-05, COMP-01 to COMP-02, FREE-01, FREE-03, FREE-04

> **Note:** FREE-02 (portfolio media uploads — images, PDFs, links) is deferred to Phase 3. User decision confirmed in 01-CONTEXT.md: Phase 1 captures text-based profile fields plus avatar/logo file uploads only.

**Plans:** 6/6 plans complete

Plans:
- [x] 01-01-PLAN.md — Turborepo monorepo scaffold + Next.js 14 app with FreelanceHub design tokens
- [ ] 01-02-PLAN.md — Supabase auth config, database schema (users/company/freelancer), RLS policies, middleware
- [ ] 01-03-PLAN.md — Homepage with dual CTAs + all auth pages (signup, login, verify, reset)
- [x] 01-04-PLAN.md — Company profile form + semi-anonymous public profile at /companies/[slug]
- [ ] 01-05-PLAN.md — Freelancer profile form with skill autocomplete + KYC-gated public profile
- [ ] 01-06-PLAN.md — Build verification + human sign-off checkpoint

**Success criteria:**
1. A new user can register as Company or Freelancer and receive a JWT session
2. A logged-in company can complete their profile including SIRET and upload a logo
3. A logged-in freelancer can complete their profile with skills, bio, and upload an avatar photo
4. Password reset via email works end-to-end
5. Monorepo builds cleanly (web, api, database packages)

---

## Phase 2: KYC System
**Goal:** Freelancers can submit KYC documents; admins can review and approve; the KYC gate is enforced platform-wide.

**Requirements:** KYC-01 to KYC-07

> **Note:** KYC-06 (12-month expiry) and KYC-07 (expiry reverts to unverified) are explicitly out of scope per user decision in 02-CONTEXT.md. KYC is permanent — no expiry, no renewal.

**Plans:** 5/5 plans complete

Plans:
- [x] 02-01-PLAN.md — KYC database schema, private storage bucket, and TypeScript types
- [x] 02-02-PLAN.md — Freelancer KYC document upload wizard with auto-save and resubmission
- [x] 02-03-PLAN.md — Admin KYC review queue with card grid, document viewer, and review actions
- [x] 02-04-PLAN.md — KYC notifications, dashboard status card, and job listing gate enforcement
- [x] 02-05-PLAN.md — Build verification and human sign-off checkpoint

**Success criteria:**
1. Freelancer can upload identity documents through a multi-step wizard
2. Documents are stored in a private Supabase Storage bucket (inaccessible via direct URL)
3. Admin sees a review queue and can Approve / Reject / Request More Info
4. Freelancer receives email + in-app notification on status change
5. Unverified freelancer sees KYC prompt on every job listing page
6. ~~KYC expiry countdown is visible on freelancer dashboard~~ (removed — KYC is permanent per user decision)

---

## Phase 3: Job Listings & Search
**Goal:** Companies can post all 3 job types; all users can browse and search; Meilisearch powers instant results.

**Requirements:** JOBS-01 to JOBS-06, SRCH-01 to SRCH-04, COMP-03 to COMP-05, FREE-02

> **Note:** FREE-02 (freelancer portfolio media uploads — images, PDFs, links) is implemented in this phase alongside job listings, as portfolio samples are most relevant when freelancers are applying to jobs.

**Plans:** 1/7 plans executed

Plans:
- [ ] 03-01-PLAN.md — Database schema + TypeScript types for jobs, portfolio, bookmarks
- [ ] 03-02-PLAN.md — Job creation form, CRUD APIs, and company job dashboard
- [ ] 03-03-PLAN.md — Freelancer portfolio system (projects with images/PDFs/links)
- [ ] 03-04-PLAN.md — Public job board with list rows, inline expand, detail page, JSON-LD, bookmarks
- [ ] 03-05-PLAN.md — Meilisearch integration, search API, live search bar and filters
- [ ] 03-06-PLAN.md — Freelancer search page (verified-only results with filters)
- [ ] 03-07-PLAN.md — Build verification and human sign-off checkpoint

**Success criteria:**
1. Company can create a fixed-price, hourly, and monthly salary job in under 5 minutes
2. All jobs appear in the public job board with correct type badges
3. Full-text search returns relevant results with <200ms latency
4. Filters (type, budget, skills, country) narrow results correctly
5. Job detail page renders JobPosting JSON-LD structured data (verified with Google Rich Results Test)
6. Freelancer can bookmark a job and find it in their saved list
7. Freelancer can upload portfolio samples (images, PDFs, links) to their profile

---

## Phase 4: Application Workflow
**Goal:** Verified freelancers can apply; companies can manage applications in a Kanban dashboard.

**Requirements:** APPL-01 to APPL-06

**Success criteria:**
1. Verified freelancer can submit an application with cover letter and screening answers
2. Unverified freelancer cannot submit an application (API + UI enforced)
3. Company sees all applications in Kanban (Submitted → Shortlisted → Interview → Hired/Rejected)
4. Company can compare two applicants side-by-side
5. Company can bulk-reject all Submitted applications with one action
6. Application analytics chart renders (total applicants, avg rate) per job

---

## Phase 5: Contracts & Payments
**Goal:** Hired freelancers have contracts; all 3 payment flows process through Stripe Connect with 15% commission.

**Requirements:** CONT-01 to CONT-04, PAY-01 to PAY-07

**Success criteria:**
1. Company can create a fixed-price contract with milestones; funds held in escrow
2. Milestone approval releases correct net amount to freelancer and commission to platform
3. Hourly timesheet is auto-approved after 48h with correct weekly invoice charged
4. Monthly salary contract auto-bills on cycle start date with pro-rata for partial months
5. Freelancer can connect their Stripe Express account and receive a test payout
6. Webhook events are idempotent (replaying a paid event does not double-charge)

---

## Phase 6: Messaging & Reviews
**Goal:** Post-application communication works; completed contracts generate reviews.

**Requirements:** MSG-01 to MSG-03, REV-01 to REV-04

**Success criteria:**
1. Verified freelancer can send a message after applying; company receives in-app notification
2. Offline user receives email notification for new messages
3. After contract completion, both parties are prompted to leave a review
4. Reviews appear publicly on profiles within 1 minute of submission
5. Freelancer aggregate rating updates on their profile after each new review

---

## Phase 7: Admin Dashboard & CRM
**Goal:** Admin has full operational visibility; Bitrix24 stays in sync.

**Requirements:** ADMN-01 to ADMN-05, CRM-01 to CRM-03, NOTF-01 to NOTF-05

**Success criteria:**
1. Admin can open the KYC queue and action a submission without leaving the dashboard
2. Commission revenue chart shows correct daily totals from Stripe data
3. Admin can open a dispute and post resolution notes visible to both parties
4. New company registration creates a Bitrix24 Contact + Deal within 30 seconds
5. CRM sync failure triggers retry; after 3 failures an alert appears in admin panel

---

## Phase 8: SEO & Internationalization
**Goal:** All public pages are SSR, indexed by Google, and fully functional in French, Arabic (RTL), and English.

**Requirements:** SEO-01 to SEO-02, I18N-01 to I18N-03

**Success criteria:**
1. Lighthouse SEO score ≥ 90 on job listing and job detail pages
2. XML sitemap is auto-generated and includes all public job + profile URLs
3. Google Rich Results Test passes for JobPosting structured data on 5 sample job pages
4. Full RTL layout renders correctly in Arabic (text direction, spacing, icons all flip)
5. Language switcher works on all pages without page reload
6. Core Web Vitals: LCP < 2.5s, CLS < 0.1, INP < 200ms on mobile (simulated 4G)

---

*Roadmap created: 2026-03-14*
*Last updated: 2026-03-14 — Phase 2 complete: KYC system fully implemented and human-verified*
