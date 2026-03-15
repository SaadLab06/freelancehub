# Phase 10: API Route Migration - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Migrate all 30+ API routes from Supabase `.from()` data query calls to Drizzle ORM query functions. Create reusable query functions in `packages/database/src/queries/`. Preserve existing API behavior (same request/response contracts, with allowed improvements). Supabase auth replacement is OUT OF SCOPE — belongs in a future phase.

</domain>

<decisions>
## Implementation Decisions

### Migration strategy
- Big bang approach — migrate all routes in one phase, no dual-system period
- One domain per plan (e.g., user queries + routes = one plan, jobs = another plan)
- Claude's discretion on work ordering within the big bang (by domain, by file, or query-functions-first)
- Clean up unused Supabase query helpers/imports as part of each domain migration (no separate cleanup phase)

### Query function API design
- Claude's discretion on structure (plain functions vs entity modules)
- Typed input objects for query parameters (e.g., `getJobs(db, { status, companyId, limit })`) — not individual positional args
- Built-in pagination: query functions accept `{ page, limit }` and return `{ data, total, hasMore }`
- Separate return types (explicit interfaces) rather than Drizzle's inferred types — gives more control over exposed shape

### Supabase client scope
- Remove Supabase imports from any file that only does data queries
- Keep Supabase client ONLY in auth-related files (until a dedicated auth migration phase)
- Remove data-only env vars if they can be separated from auth env vars
- Extract auth checks (e.g., `supabase.auth.getUser()`) into middleware/helpers so route handlers only deal with Drizzle queries

### Behavior preservation
- Semantically equivalent with allowed improvements: consistent casing, null handling, better error messages, add missing fields
- Claude's discretion on Supabase quirks — fix or replicate case by case
- Claude's discretion on error response format — may adopt a standard shape or match current
- Claude's discretion on error handling pattern (throw vs result objects)

### Claude's Discretion
- Query function structure (plain functions vs entity modules)
- Work ordering within the big bang migration
- Supabase quirk handling (fix vs replicate, case by case)
- Error response format and error handling pattern
- Any technical implementation details not specified above

</decisions>

<specifics>
## Specific Ideas

- User wants full Supabase removal eventually — this phase is the data query step, auth migration deferred to future phase
- Auth logic should be extracted to middleware, not left inline in route handlers
- Query functions should use typed input objects for extensibility
- Pagination should be a first-class concern in query functions

</specifics>

<deferred>
## Deferred Ideas

- Full Supabase client removal (including auth) — future "Auth Migration" phase
- Supabase auth replacement with custom auth solution — separate phase

</deferred>

---

*Phase: 10-api-route-migration*
*Context gathered: 2026-03-15*
