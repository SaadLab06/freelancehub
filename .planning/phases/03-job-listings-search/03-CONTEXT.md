# Phase 3: Job Listings & Search - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Companies can post all 3 job types (fixed-price, hourly, monthly salary) with screening questions and draft support. All users can browse a public job board with instant Meilisearch-powered search and filters. Freelancers can bookmark jobs and upload portfolio samples (images, PDFs, links) to their profile. Companies can search freelancers on a separate page. Applications and interactions are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Job creation flow
- Single scrollable form (not wizard) with sections — type selector adapts fields dynamically
- Claude's discretion on whether to start with a type selection screen or inline type picker
- Draft support — companies can save jobs as draft and publish later
- Screening questions support 3 types: free text, yes/no, and multiple choice (up to 5 questions per job)
- Editing a published job saves changes immediately (no re-publish step)
- Preview step before publishing — company sees the job as freelancers will see it
- Claude's discretion on whether to include job duplication feature

### Company job dashboard
- Tabbed layout: Active / Drafts / Closed tabs to organize postings

### Job board layout
- List rows (horizontal rows, single column) — not cards or split view
- Each row shows: job title, company name, and company logo
- Claude's discretion on additional row info (type badge, budget, skills tags, posted date) — keep rows clean but informative
- Default sort: most recent first
- Inline expand on row click — expanded view shows full job details without navigating away
- Each job also has a dedicated /jobs/[slug] page for SEO (JobPosting JSON-LD) and sharing
- Expanded inline view includes a "View full page" link to the detail page

### Search & filtering
- Top filter bar — horizontal filter chips/dropdowns above results (not sidebar)
- Live/instant search — results update as user types with debounce (leveraging Meilisearch speed)
- Filters sync to URL query params — /jobs?type=hourly&skills=react is shareable and bookmarkable
- Freelancer search (SRCH-02) is a separate /freelancers page with its own filters (skills, availability, rating)

### Portfolio uploads
- Portfolio items are "project cards" — each project has a title, description, and multiple attachments (images, PDFs, links)
- Up to 20 portfolio projects per freelancer
- Visual grid/gallery display on public profile — thumbnail grid with click-to-expand
- Projects can be tagged with skills from the freelancer's skill set

### Claude's Discretion
- Exact form field ordering and section grouping for job creation
- Whether to include job duplication feature
- Additional metadata shown on job list rows beyond title/company/logo
- Loading states, empty states, and error handling patterns
- Upload size limits and supported file formats for portfolio
- Cover image selection for portfolio gallery thumbnails

</decisions>

<specifics>
## Specific Ideas

- Job board rows should be clean and scannable — user chose minimal info (title + company + logo) rather than dense rows
- Inline expand is the primary browsing interaction — full page exists for SEO/sharing only
- Live search is a key experience feature — Meilisearch should make this feel instant
- Portfolio is project-based (not single-file uploads) with skill tagging — designed to help companies evaluate freelancers in context

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-job-listings-search*
*Context gathered: 2026-03-15*
