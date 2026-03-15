# Requirements: FreelanceHub

**Defined:** 2026-03-14
**Core Value:** French businesses can reliably hire KYC-verified Maghreb freelancers — every applicant is identity-verified before they can apply.

## v1 Requirements

### Authentication

- [x] **AUTH-01**: User can register as either a Company or Freelancer (role selected at signup)
- [x] **AUTH-02**: User can log in with email and password
- [x] **AUTH-03**: User session persists across browser refresh (JWT, 7-day expiry)
- [x] **AUTH-04**: User can reset password via email link
- [x] **AUTH-05**: User can log out from any page

### Company Profile

- [x] **COMP-01**: Company can complete profile (name, SIRET number, industry, description, logo)
- [x] **COMP-02**: Company profile is publicly visible at `/companies/[slug]`
- [x] **COMP-03**: Company can post a job offer (fixed-price, hourly, or monthly salary type)
- [x] **COMP-04**: Company can edit and close job postings
- [x] **COMP-05**: Company can view all their active and past job postings in a dashboard

### Freelancer Profile

- [x] **FREE-01**: Freelancer can complete profile (name, country, skills, hourly rate, bio, portfolio)
- [x] **FREE-02**: Freelancer can upload portfolio samples (images, PDFs, links)
- [x] **FREE-03**: Freelancer profile is publicly visible at `/freelancers/[username]` (only if KYC verified)
- [x] **FREE-04**: Freelancer can set availability status (available / not available)

### KYC Verification

- [x] **KYC-01**: Freelancer can initiate KYC by uploading identity documents via a wizard
- [x] **KYC-02**: KYC documents are stored encrypted (AES-256 at rest in S3 with KMS)
- [x] **KYC-03**: Admin can review KYC queue: Approve / Reject (with reason) / Request More Info
- [x] **KYC-04**: Freelancer is notified by email + in-app on KYC status change
- [x] **KYC-05**: Unverified freelancer sees "Complete KYC to Apply" prompt on every job listing
- [x] **KYC-06**: KYC is valid for 12 months; freelancer notified 30 days before expiry
- [x] **KYC-07**: Expired KYC reverts freelancer to Unverified state (cannot apply until renewed)

### Job Listings

- [x] **JOBS-01**: Company can create a fixed-price job (title, description, budget, milestones, deadline)
- [x] **JOBS-02**: Company can create an hourly job (title, description, hourly rate range, hrs/week, duration)
- [x] **JOBS-03**: Company can create a monthly salary job (title, description, monthly rate, duration, trial period)
- [x] **JOBS-04**: All jobs are publicly browseable by all users (verified and unverified)
- [x] **JOBS-05**: Company can add up to 5 screening questions to a job posting
- [x] **JOBS-06**: Job detail page includes Google for Jobs (JobPosting JSON-LD structured data)

### Search & Discovery

- [x] **SRCH-01**: Freelancer can search and filter jobs (keyword, type, budget, skills, country)
- [x] **SRCH-02**: Company can search and filter freelancers (skills, availability, experience, rating)
- [x] **SRCH-03**: Unverified freelancers are invisible in company freelancer search results
- [x] **SRCH-04**: Freelancer can save/bookmark job listings

### Applications

- [ ] **APPL-01**: Verified freelancer can submit application (cover letter, proposed rate, timeline, portfolio)
- [ ] **APPL-02**: Freelancer can answer screening questions when applying
- [ ] **APPL-03**: Company views applications in Kanban (Submitted → Shortlisted → Interview → Hired/Rejected)
- [ ] **APPL-04**: Company can perform bulk actions (reject all, shortlist multiple)
- [ ] **APPL-05**: Company can compare applicants side-by-side (skills match %, rate, rating, KYC status)
- [ ] **APPL-06**: Application analytics per job (total applicants, avg proposed rate, skill distribution)

### Contracts

- [ ] **CONT-01**: Company can create a fixed-price contract with the hired freelancer
- [ ] **CONT-02**: Company can create an hourly contract with weekly timesheet approval
- [ ] **CONT-03**: Company can create a monthly salary contract with auto-billing cycle
- [ ] **CONT-04**: Contract has states: Draft → Active → Paused → Completed → Disputed → Cancelled

### Payments

- [ ] **PAY-01**: Company pays fixed-price project upfront (escrow via Stripe PaymentIntent manual capture)
- [ ] **PAY-02**: On milestone approval, escrow releases to freelancer (net amount, after 15% fee)
- [ ] **PAY-03**: Hourly freelancer logs hours daily; weekly timesheet auto-approved after 48h if no dispute
- [ ] **PAY-04**: Hourly invoice charged to company weekly (hours × rate + 15% fee)
- [ ] **PAY-05**: Monthly salary auto-charged on billing cycle (rate + 15% fee); pro-rata for partial months
- [ ] **PAY-06**: Platform commission (15%) automatically split to BDCH Stripe account on every transaction
- [ ] **PAY-07**: Freelancer can connect Stripe Express account to receive payouts

### Messaging

- [ ] **MSG-01**: Verified freelancer can message a company after submitting an application
- [ ] **MSG-02**: Company can message shortlisted or hired freelancers
- [ ] **MSG-03**: Messages are delivered in-app and via email notification if user is offline

### Reviews & Ratings

- [ ] **REV-01**: Both parties can submit a review after contract completion
- [ ] **REV-02**: Reviews include star rating (1-5) + written feedback
- [ ] **REV-03**: Reviews are public on freelancer and company profiles
- [ ] **REV-04**: Freelancer's aggregate rating is visible on their profile and search results

### Admin Dashboard

- [ ] **ADMN-01**: Admin can review and action KYC submissions (Approve/Reject/Request More Info)
- [ ] **ADMN-02**: Admin can moderate job postings (remove violating posts)
- [ ] **ADMN-03**: Admin can view commission revenue dashboard (daily/monthly totals)
- [ ] **ADMN-04**: Admin can manage disputes between company and freelancer
- [ ] **ADMN-05**: Admin can configure platform settings (commission rate, KYC requirements)

### CRM Integration

- [ ] **CRM-01**: New company registration creates a Bitrix24 Contact + Deal
- [ ] **CRM-02**: Contract creation syncs to Bitrix24 Deal with amount and type
- [ ] **CRM-03**: CRM sync failures are retried 3 times with exponential backoff

### Notifications

- [ ] **NOTF-01**: Freelancer receives in-app + email notification on KYC status change
- [ ] **NOTF-02**: Company receives in-app + email notification when a new application arrives
- [ ] **NOTF-03**: Both parties notified when a contract state changes
- [ ] **NOTF-04**: Both parties notified when a payment event occurs (escrow funded, payout sent)
- [ ] **NOTF-05**: Freelancer receives job alert emails for new matching jobs (if opted in)

### SEO & i18n

- [ ] **SEO-01**: All public pages (jobs, profiles, categories) are SSR with unique meta + OG tags
- [ ] **SEO-02**: Auto-generated XML sitemap with all public job and profile URLs
- [ ] **I18N-01**: Full French UI (primary language)
- [ ] **I18N-02**: Full Arabic RTL UI (secondary language)
- [ ] **I18N-03**: English UI (tertiary)

---

## v2 Requirements

### Mobile App
- **MOB-01**: React Native app (iOS + Android) for Maghreb mobile-first users

### Real-Time Chat
- **CHAT-01**: WebSocket-based real-time messaging (Socket.io)

### Advanced Hourly Billing
- **HRLY-01**: Platform time-tracker integration (screenshots, activity levels)

### Subscription Billing
- **SUB-01**: Premium company plans (featured job listings, unlimited applications)

### Analytics
- **ANLX-01**: Freelancer earnings dashboard with historical charts
- **ANLX-02**: Company hiring analytics (time-to-hire, cost per hire)

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| Multi-currency payments | Platform is EUR-only; eliminates exchange rate complexity |
| Video calls / screen sharing | Not core to marketplace value; use external tools |
| AI-based freelancer matching | Manual search sufficient for v1; data needed to train models |
| OAuth social login | Email/password sufficient for v1 |
| Escrow dispute auto-resolution | Requires human admin review; complex arbitration logic |
| Freelancer service packages (Fiverr model) | Platform is employer-driven; freelancers don't post services |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 to AUTH-05 | Phase 1 | Complete |
| COMP-01 to COMP-02, FREE-01 to FREE-04 | Phase 1 | Pending |
| KYC-01 to KYC-07 | Phase 2 | Pending |
| JOBS-01 to JOBS-06, SRCH-01 to SRCH-04 | Phase 3 | Pending |
| APPL-01 to APPL-06 | Phase 4 | Pending |
| CONT-01 to CONT-04, PAY-01 to PAY-07 | Phase 5 | Pending |
| MSG-01 to MSG-03, REV-01 to REV-04 | Phase 6 | Pending |
| ADMN-01 to ADMN-05, CRM-01 to CRM-03 | Phase 7 | Pending |
| NOTF-01 to NOTF-05, SEO-01 to I18N-03 | Phase 8 | Pending |

**Coverage:**
- v1 requirements: 58 total
- Mapped to phases: 58
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-14*
*Last updated: 2026-03-14 after initialization*
