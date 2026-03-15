# Phase 9: Drizzle Schema & Database Package - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Define all 12 database tables as Drizzle ORM schemas in `packages/database`, making it the single source of truth for schema definitions and TypeScript types. Replace existing manual TypeScript interfaces with Drizzle-inferred types. Does not include business logic, API routes, or query abstractions — only schema, types, and client setup.

</domain>

<decisions>
## Implementation Decisions

### Schema file organization
- Claude's discretion on file structure (one-per-table vs grouped by domain)
- Claude's discretion on where relations are defined (inline vs separate file)
- Enums: Claude decides based on existing Supabase schema (pgEnum vs TS unions)
- **Full constraints required** — schema must mirror all defaults, not-nulls, and checks from Supabase. The schema is the complete truth, not just column types

### Type export strategy
- Claude's discretion on export pattern (barrel vs namespaced)
- Claude's discretion on which inferred types to export ($inferSelect, $inferInsert, or both)
- Claude's discretion on naming convention for exported types
- Claude's discretion on whether to include helper types (partials, with-relations) or keep raw inferred only

### Client configuration
- **pg.Pool with environment variables** — use DATABASE_URL from env, standard pg.Pool connection
- **Query logging enabled in development** — console output of SQL queries during dev for debugging
- Claude's discretion on singleton vs factory pattern for the exported client
- Claude's discretion on whether to include drizzle-kit migration setup or defer to later phase

### Manual type migration
- **Replace all manual interfaces at once** — clean break, not gradual
- Claude's discretion on handling computed/extra fields not in DB (extend vs separate view types)
- Claude's discretion on whether to delete old type files or use deprecation markers
- Claude's discretion on whether to update all import paths now or let consumers migrate

### Claude's Discretion
- Schema file organization approach (one-per-table vs grouped)
- Relations file placement (inline vs separate)
- Enum strategy (pgEnum vs TS unions — match existing Supabase)
- Export pattern and naming conventions
- Client singleton vs factory
- drizzle-kit migration setup inclusion
- Computed field handling strategy
- Old type file cleanup strategy
- Import path migration scope

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. User trusts Claude's judgment on most implementation details. The two firm decisions are:

1. Full constraints in schema (not minimal) — schema must be the complete truth
2. Replace all manual interfaces at once — not gradual migration

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 09-drizzle-schema-database-package*
*Context gathered: 2026-03-15*
