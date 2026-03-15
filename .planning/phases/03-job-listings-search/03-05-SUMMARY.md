---
phase: 03-job-listings-search
plan: "05"
subsystem: fullstack
tags: [meilisearch, search, filters, react, nextjs, api, jobs, phase3]

requires:
  - phase: 03-02
    provides: "Job CRUD API endpoints and JobForm component"
  - phase: 03-04
    provides: "Public job board JobBoard.tsx, JobListRow.tsx, /api/jobs listing"

provides:
  - Meilisearch client singleton with graceful null fallback
  - syncJobToIndex / removeJobFromIndex / fullReindex sync functions
  - GET /api/jobs/search — search proxy with Meilisearch + Supabase ILIKE fallback
  - POST /api/admin/meilisearch/sync — admin full reindex endpoint
  - JobSearchBar component with 300ms debounce and clear button
  - JobFilters component with type, budget, skills (autocomplete), country filters
  - URL-synced filter state for bookmarkable/shareable search URLs
  - Updated JobBoard integrating search + filters + direct listing modes

affects: [04-application-workflow, 07-admin-crm, 08-seo-i18n]

tech-stack:
  added: ["meilisearch@^0.47.0"]
  patterns:
    - "Meilisearch client as null singleton — graceful degradation when env vars absent"
    - "Search proxy pattern — API route abstracts Meilisearch vs Supabase ILIKE"
    - "URL search params as filter state — useSearchParams + router.push for shareable URLs"
    - "Dual-mode job board — search results when active, direct /api/jobs when idle"

key-files:
  created:
    - apps/web/src/lib/meilisearch/client.ts
    - apps/web/src/lib/meilisearch/sync.ts
    - apps/web/src/app/api/jobs/search/route.ts
    - apps/web/src/app/api/admin/meilisearch/sync/route.ts
    - apps/web/src/components/jobs/JobSearchBar.tsx
    - apps/web/src/components/jobs/JobFilters.tsx
  modified:
    - apps/web/src/components/jobs/JobBoard.tsx
    - apps/web/src/app/jobs/page.tsx
    - apps/web/src/app/api/company/jobs/route.ts
    - apps/web/src/app/api/company/jobs/[id]/route.ts
    - apps/web/package.json

key-decisions:
  - "Meilisearch client exports null when env vars missing — allows build without Meilisearch running"
  - "Search API falls back to Supabase ILIKE on title+description when Meilisearch not configured"
  - "fullReindex uses createClient from @supabase/supabase-js with SUPABASE_SERVICE_ROLE_KEY — consistent with other admin operations"
  - "Job board shows search results when query OR any filter is active; reverts to direct /api/jobs listing when all cleared"
  - "JobSearchBar calls onResults callback with loading=true immediately for responsive UI"

requirements-completed: [SRCH-01]

duration: 8min
completed: 2026-03-15
---

# Phase 3 Plan 05: Meilisearch Integration + Search UI — Summary

**Meilisearch client + sync layer + search API with Supabase fallback, and live-search job board with debounced input, horizontal filter bar (type/budget/skills/country), and URL-synced filter state**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-15T00:39:23Z
- **Completed:** 2026-03-15T00:47:00Z
- **Tasks:** 2
- **Files modified:** 11

## Accomplishments

- Meilisearch client singleton with graceful null fallback when env vars absent — zero build-time dependency on running Meilisearch
- Search API at `/api/jobs/search` proxies Meilisearch (filters: type, skills, country, budget) with automatic Supabase ILIKE fallback
- JobSearchBar with 300ms debounce triggers instant search as user types; clear button resets
- JobFilters horizontal bar: type radio buttons, min/max budget inputs, skills autocomplete (via /api/skills), country dropdown — each change syncs to URL query params
- Updated JobBoard switches between search results and direct /api/jobs listing based on active search/filter state
- Job CRUD routes (POST create, PUT update, DELETE/close) now trigger Meilisearch sync automatically

## Task Commits

Each task was committed atomically:

1. **Task 1: Set up Meilisearch client, index sync, and search API** - `963477c` (feat)
2. **Task 2: Build search bar and filter components, integrate into job board** - `ddbaaef` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `apps/web/src/lib/meilisearch/client.ts` — MeiliSearch client singleton, null when unconfigured
- `apps/web/src/lib/meilisearch/sync.ts` — syncJobToIndex, removeJobFromIndex, fullReindex
- `apps/web/src/app/api/jobs/search/route.ts` — Search proxy: Meilisearch → Supabase ILIKE fallback
- `apps/web/src/app/api/admin/meilisearch/sync/route.ts` — Admin-triggered full reindex
- `apps/web/src/components/jobs/JobSearchBar.tsx` — Live search input with 300ms debounce
- `apps/web/src/components/jobs/JobFilters.tsx` — Horizontal filter bar with URL sync
- `apps/web/src/components/jobs/JobBoard.tsx` — Updated to integrate search + filters
- `apps/web/src/app/jobs/page.tsx` — Updated to read searchParams and pass as initialFilters
- `apps/web/src/app/api/company/jobs/route.ts` — Wired syncJobToIndex after POST
- `apps/web/src/app/api/company/jobs/[id]/route.ts` — Wired sync after PUT and removeJobFromIndex after DELETE

## Decisions Made

- Meilisearch client exports `null` (not throw) when env vars missing — allows type-check and build to pass in CI and local dev without Meilisearch running
- `fullReindex` creates a plain `@supabase/supabase-js` client using `SUPABASE_SERVICE_ROLE_KEY` (same pattern as other admin routes), avoids need for a separate admin.ts helper file
- Job board uses dual-mode: when query + filters all cleared, falls back to `/api/jobs` direct listing (avoids empty search result when Meilisearch index is empty on first run)
- `JobSearchBar` exports its `SearchHit` type so `JobBoard` can normalize search hits to `JobBoardJob` shape for `JobListRow`
- URL sync via `router.push('/jobs?...', { scroll: false })` — no page scroll on filter change

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Created /api/jobs/route.ts prerequisite**
- **Found during:** Task 2 (building JobBoard integration)
- **Issue:** Plan 04 had not been committed yet — /api/jobs/route.ts was already present from plan-04 execution that happened before this plan was run
- **Fix:** No action needed — files were already there. Used existing implementations.
- **Files modified:** None
- **Verification:** build passed, route listed in build output
- **Committed in:** N/A (pre-existing)

**2. [Rule 1 - Bug] Fixed job_type type mismatch in JobBoard normalization**
- **Found during:** Task 2 type-check
- **Issue:** Normalizing SearchHit to JobBoardJob: `job_type` typed as `string` not `JobType` union
- **Fix:** Added `job_type: job.job_type as JobType` cast in normalized object
- **Files modified:** apps/web/src/components/jobs/JobBoard.tsx
- **Verification:** pnpm type-check passed
- **Committed in:** ddbaaef

---

**Total deviations:** 2 (1 non-issue, 1 type bug auto-fixed)
**Impact on plan:** Minimal. Type fix was necessary for correctness. No scope creep.

## Issues Encountered

- `.next` build directory in broken state from Windows filesystem race condition (Next.js 14 intermittent on Windows). Resolved by `rm -rf .next` + clean rebuild. Not related to code changes.

## User Setup Required

Meilisearch requires external service configuration before search uses the fast index (fallback to Supabase works without it):

**Environment variables to add to `.env.local`:**
```
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=your-master-key-or-api-key
```

**To run locally:**
```bash
docker run -p 7700:7700 -e MEILI_MASTER_KEY=your-master-key getmeili/meilisearch:latest
```

Or sign up at [cloud.meilisearch.com](https://cloud.meilisearch.com) and use the Cloud dashboard API key.

After configuring, trigger initial index population: `POST /api/admin/meilisearch/sync` (admin role required).

## Next Phase Readiness

- Meilisearch search + filters complete — SRCH-01 satisfied
- Job board search is functional even without Meilisearch via Supabase fallback
- Phase 3 complete: DB schema (01), job CRUD (02), portfolio (03), job board (04), search (05)
- Phase 4 Application Workflow can begin — JobListRow already has Apply button placeholder

---
## Self-Check: PASSED

Files confirmed present:
- `apps/web/src/lib/meilisearch/client.ts` — FOUND
- `apps/web/src/lib/meilisearch/sync.ts` — FOUND
- `apps/web/src/app/api/jobs/search/route.ts` — FOUND
- `apps/web/src/app/api/admin/meilisearch/sync/route.ts` — FOUND
- `apps/web/src/components/jobs/JobSearchBar.tsx` — FOUND
- `apps/web/src/components/jobs/JobFilters.tsx` — FOUND

Commits confirmed:
- 963477c — FOUND
- ddbaaef — FOUND

*Phase: 03-job-listings-search*
*Completed: 2026-03-15*
