# Phase 1: Foundation - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Monorepo scaffold, authentication system, and basic company/freelancer profiles. Users can register (as Company or Freelancer), verify their email, log in, and complete a profile. This phase does NOT include KYC, job listings, or portfolio media uploads.

</domain>

<decisions>
## Implementation Decisions

### Registration flow
- Two dedicated landing paths: "I'm Hiring" CTA → company signup page, "I'm a Freelancer" CTA → freelancer signup page (no shared toggle form)
- Signup fields: email + password + name (company name for companies, full name for freelancers)
- After account creation: redirect to "Check your email" page; user must verify email before accessing anything
- After email verification: redirect to profile completion form (single long scrollable form)
- Google OAuth is supported in addition to email+password
- Separate sub-app routing: company dashboard lives at /company/*, freelancer at /freelancer/*
- Password reset link expires in 1 hour, no extra security step (single-step reset form)

### Profile onboarding
- Single long scrollable form with all profile fields grouped into sections (not a wizard)
- Required fields before accessing dashboard:
  - Company: company name + SIRET number
  - Freelancer: name + at least 1 skill
- Skills entry: autocomplete from a predefined skills list, but custom skills are allowed if not found
- Avatar/logo upload included in this phase (profile photo for freelancers, company logo for companies)
- Portfolio media uploads (images, PDFs) deferred to a later phase — Phase 1 only captures text-based profile fields
- Freelancer country field: Algeria only (dropdown with single option — platform targets Algerian freelancers)

### Auth page design
- Layout: full-page hero — form overlaid on or beside a full-page background image or gradient
- Landing page included in this phase (not just auth pages) — homepage has the two role CTAs that feed into separate signup paths
- Visual design: replicate the existing reference site https://freelancehub.bdch-services.com/ exactly
- "Remember me" checkbox on login form, unchecked by default — unchecked = 7-day JWT, checked = 30-day session
- Session strategy: Claude's discretion (see below)

### Public profiles — Platform protection
- Companies are semi-anonymous to prevent off-platform arrangements:
  - Company name is NOT shown publicly
  - No contact info, SIRET, or any identifying info exposed
  - Public company profile shows: verified badge, industry, and posting/hire history counts
- Freelancer profiles at /freelancers/[username] are only public if KYC verified:
  - Unverified: private preview for the profile owner only (URL returns 403/redirect for anyone else)
  - Verified: shows name, skills, bio, hourly rate, availability status, KYC verified badge
- No company name shown on job proposals — only the hiring contact's name (or anonymous company label)

### Claude's Discretion
- JWT session strategy (access + refresh token architecture vs. hard expiry) — implement based on security best practices
- Loading states, error message style on auth forms
- Exact profile completion % indicator design
- Exact skill tag UI component implementation

</decisions>

<specifics>
## Specific Ideas

- Design reference: https://freelancehub.bdch-services.com/ — replicate this site's visual design exactly across all pages in this phase
- "I'm Hiring" / "I'm a Freelancer" split CTA on homepage is the entry point to the two separate registration paths
- Platform protection pattern: no company name, no direct contact info anywhere that could facilitate off-platform deals — similar to how Upwork hides company details

</specifics>

<deferred>
## Deferred Ideas

- Portfolio media uploads (images, PDFs, links — FREE-02) — deferred to a later phase
- LinkedIn OAuth — mentioned as a possibility but not included in Phase 1 (Google only)
- French and Arabic (RTL) language support — Phase 8 covers internationalization
- "Forgot password" additional security step (e.g., confirm old password) — not needed for MVP

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-03-14*
