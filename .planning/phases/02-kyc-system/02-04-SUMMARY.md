---
phase: 02-kyc-system
plan: 04
subsystem: notifications, ui
tags: [nextjs, supabase, resend, tailwind, typescript, kyc, notifications]

# Dependency graph
requires:
  - phase: 02-kyc-system
    plan: 02
    provides: "KYC wizard, /api/kyc/status, /api/kyc/submit, freelancer dashboard with inline KYC card"
  - phase: 02-kyc-system
    plan: 03
    provides: "POST /api/admin/kyc/[id]/review, kyc_notifications table, admin review queue"

provides:
  - "GET /api/kyc/notifications — authenticated user notifications with unread_count"
  - "PATCH /api/kyc/notifications — mark notifications read by ID list or mark_all_read"
  - "sendKycStatusEmail helper in apps/web/src/lib/email.ts (Resend SDK, graceful fallback)"
  - "NotificationBell client component — unread badge, dropdown, 30s polling"
  - "KycStatusCard server component — 6 states with color-coded cards and CTAs"
  - "Freelancer dashboard updated — KycStatusCard at top, NotificationBell in nav"
  - "/jobs page — placeholder grid with KYC gate for unverified freelancers"
  - "KycGateBanner + KycGateApplyButton components — subtle amber banner + disabled apply button"

affects: [02-05-phase-completion, 03-job-listings]

# Tech tracking
tech-stack:
  added:
    - resend (email delivery SDK)
  patterns:
    - "Graceful email degradation — RESEND_API_KEY check before send, errors logged but never thrown"
    - "30s polling pattern for notifications — setInterval in useEffect with cleanup"
    - "Server Component KYC gate — server-side role + is_kyc_verified check, renders gate only when needed"

key-files:
  created:
    - apps/web/src/lib/email.ts
    - apps/web/src/app/api/kyc/notifications/route.ts
    - apps/web/src/components/ui/NotificationBell.tsx
    - apps/web/src/components/freelancer/KycStatusCard.tsx
    - apps/web/src/app/jobs/page.tsx
    - apps/web/src/components/jobs/KycGateBanner.tsx
  modified:
    - apps/web/src/app/api/admin/kyc/[id]/review/route.ts
    - apps/web/src/app/freelancer/dashboard/page.tsx

key-decisions:
  - "Resend SDK with graceful RESEND_API_KEY fallback — email send skipped with console.warn when key not set, allowing dev/test without email config"
  - "KYC gate uses browse-freely approach — KycGateBanner is a subtle amber bar (not modal/blocking), apply button is disabled gray with tooltip, per user decision"
  - "KycStatusCard extracted from inline dashboard code — replaces inline Plan 02-02 card with proper standalone component taking submission + documents props"
  - "Notifications use admin client with user_id filter — kyc_notifications table may lack RLS, admin client ensures correct isolation"

# Metrics
duration: 5min
completed: 2026-03-14
---

# Phase 2 Plan 04: KYC Notifications, Dashboard Status Card, and Job Listings KYC Gate

**In-app + email notifications for KYC status changes, extracted KycStatusCard with 6 states, placeholder job listings page with subtle KYC gate banner and disabled apply button for unverified freelancers**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-14T21:06:59Z
- **Completed:** 2026-03-14T21:11:59Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

### Task 1: KYC Notification System

- Updated `POST /api/admin/kyc/[id]/review` to INSERT a `kyc_notifications` row after each review action (approve/reject/request_more_info) with appropriate title + message text
- Added `sendKycStatusEmail` call after each action using helper in `apps/web/src/lib/email.ts`
- Created `apps/web/src/lib/email.ts`: `sendKycStatusEmail(to, subject, htmlBody)` using Resend SDK — gracefully skips when `RESEND_API_KEY` not set (console.warn + return), wraps send in try/catch (errors logged, never rethrown)
- Created `GET /api/kyc/notifications`: returns notifications for authenticated user ordered by created_at DESC, supports `unread_only` query param, returns `{ notifications, unread_count }`
- Created `PATCH /api/kyc/notifications`: accepts `{ notification_ids: string[] }` or `{ mark_all_read: true }`, marks notifications as read with user_id filter for security
- Created `NotificationBell` client component: bell SVG icon with red badge for unread count, dropdown showing up to 10 recent notifications with time-ago formatting, "Mark all as read" link, 30s polling via `setInterval`, outside-click close handler

### Task 2: Dashboard Status Card + Job Listings KYC Gate

- Created `KycStatusCard.tsx`: Server Component with 6 states — not started (blue + "Start Verification" green CTA), draft (blue + "Resume Verification" green CTA), pending_review (yellow + clock icon), approved (green + checkmark), rejected (red + rejection reason + "Resubmit" orange CTA), more_info_requested (orange + checklist items + flagged docs + "Update Documents" orange CTA)
- Updated `freelancer/dashboard/page.tsx`: replaced inline card with `<KycStatusCard submission={...} documents={...} />`, added `<NotificationBell />` to nav, fetches full `KycSubmission` + `KycDocument[]` server-side
- Created `/jobs/page.tsx`: Server Component with placeholder grid of 4 job cards (title, company, budget, type badge, skills tags, description), fetches user's freelancer profile to determine KYC status, renders KycGateBanner for unverified freelancers
- Created `KycGateBanner`: subtle amber-50 bar with info icon + "Verify now" link to /freelancer/kyc — NOT a modal, NOT blocking
- Created `KycGateApplyButton`: green "Apply" button when verified, disabled gray "Apply" button with `title="Complete KYC to apply"` tooltip when unverified

## Task Commits

1. **Task 1: KYC notification system** - `0158e53` (feat)
2. **Task 2: KYC status card, dashboard update, job listings with KYC gate** - `6b50cfe` (feat)

## Files Created/Modified

- `apps/web/src/lib/email.ts` — sendKycStatusEmail + buildKycEmailHtml helpers (Resend SDK, graceful fallback)
- `apps/web/src/app/api/kyc/notifications/route.ts` — GET (list + unread_count) + PATCH (mark read)
- `apps/web/src/components/ui/NotificationBell.tsx` — bell icon, unread badge, dropdown, 30s polling
- `apps/web/src/components/freelancer/KycStatusCard.tsx` — 6-state KYC card component
- `apps/web/src/app/jobs/page.tsx` — placeholder job listings with KYC gate
- `apps/web/src/components/jobs/KycGateBanner.tsx` — subtle amber banner + KycGateApplyButton
- `apps/web/src/app/api/admin/kyc/[id]/review/route.ts` — adds notification INSERT + email send per review action
- `apps/web/src/app/freelancer/dashboard/page.tsx` — uses KycStatusCard + NotificationBell

## Decisions Made

- **Resend SDK with graceful fallback**: dev/test environments work without `RESEND_API_KEY` configured — email send is skipped with `console.warn`, never throws
- **KYC gate is browse-freely**: users can view job listings without being blocked; only the apply action is restricted. Gate is a subtle amber banner + disabled button, not a modal or session interruption. This matches the user decision from plan context.
- **KycStatusCard extracted as standalone**: the inline card from Plan 02-02 dashboard is replaced with a proper `KycStatusCard` component taking `submission: KycSubmission | null` and `documents: KycDocument[]` props — enables reuse and better data flow
- **Admin client for notifications API**: `kyc_notifications` table may not have RLS policies configured, so the notifications API uses the admin client filtered by `user_id` for correct isolation

## Deviations from Plan

None — plan executed exactly as written.

## User Setup Required

To enable email notifications:
1. Sign up at [resend.com](https://resend.com) and create an API key
2. Set `RESEND_API_KEY=re_...` in `apps/web/.env.local`
3. Optionally set `RESEND_FROM_EMAIL` to a verified custom sender domain (defaults to `onboarding@resend.dev` for sandbox)
4. Set `NEXT_PUBLIC_APP_URL` for the CTA link in emails (e.g. `http://localhost:3000`)

## Self-Check: PASSED

| Check | Result |
|-------|--------|
| `apps/web/src/lib/email.ts` | FOUND |
| `apps/web/src/app/api/kyc/notifications/route.ts` | FOUND |
| `apps/web/src/components/ui/NotificationBell.tsx` | FOUND |
| `apps/web/src/components/freelancer/KycStatusCard.tsx` | FOUND |
| `apps/web/src/app/jobs/page.tsx` | FOUND |
| `apps/web/src/components/jobs/KycGateBanner.tsx` | FOUND |
| Commit `0158e53` (Task 1) | FOUND |
| Commit `6b50cfe` (Task 2) | FOUND |
| `pnpm type-check` | PASSED |
| `pnpm build` | PASSED (29/29 pages) |

---
*Phase: 02-kyc-system*
*Completed: 2026-03-14*
