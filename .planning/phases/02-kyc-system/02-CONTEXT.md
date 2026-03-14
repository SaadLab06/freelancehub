# Phase 2: KYC System - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Freelancers submit identity documents through a guided wizard; admins review submissions in a queue and can approve, reject, or request more information; KYC status is enforced platform-wide (apply button locked for unverified freelancers). Document storage, notifications, and status display are all in scope. Job creation and application submission are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Document wizard flow
- Required documents: national ID (front + back) + live selfie photo for liveness check
- Wizard structure: Claude's discretion (pick the structure that fits this kind of multi-step document upload)
- Auto-save progress — freelancer can exit mid-wizard and resume from where they left off
- On resubmission after rejection: freelancer sees exactly which sections were flagged and can re-upload only those documents (not restart from scratch)

### Admin review queue UX
- Display as a card grid with status badges — each card shows freelancer avatar, name, document thumbnails, submission date, days waiting
- Filtering: filter by status (Pending / Approved / Rejected) + sort by submission date
- "Request More Info" action: admin picks from a checklist of common issues (blurry photo, expired document, selfie mismatch, etc.) with an optional free-text note

### KYC status & freelancer feedback
- Freelancer dashboard: prominent status card with current status + next action CTA (e.g. "Complete your KYC", "Resubmit documents", "KYC Approved")
- When admin requests more info: freelancer sees a notification with the flagged checklist + a resubmit button targeting only the flagged sections
- On rejection: freelancer sees the rejection reason clearly + option to appeal (contact support link or resubmit flow)
- Notifications: both email + in-app for every KYC status change (approved, rejected, info requested)

### Gate enforcement
- Unverified freelancers can browse job listings freely — only the apply action is blocked
- On job listing pages: subtle top banner + apply button disabled with "Complete KYC to apply" tooltip
- No modal or session-blocking behavior

### KYC expiry
- KYC is a one-time permanent verification — no expiry, no renewal, no countdown
- The roadmap success criterion about "expiry countdown" is explicitly out of scope — do NOT build expiry UI or logic

### Claude's Discretion
- Exact wizard step layout and step count (1-page accordion vs multi-step — whatever works best for this document type)
- Loading/processing states during upload
- Document preview within the wizard before submission
- Exact card design details in admin queue

</decisions>

<specifics>
## Specific Ideas

- The "Request More Info" checklist on the admin side directly maps to the resubmit flow on the freelancer side — the same flagged items drive what gets highlighted for resubmission
- Selfie verification should feel like a liveness check (not just a static photo upload)

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-kyc-system*
*Context gathered: 2026-03-14*
