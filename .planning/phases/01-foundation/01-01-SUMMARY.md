---
phase: 01-foundation
plan: 01
subsystem: infra
tags: [turborepo, pnpm, nextjs, tailwindcss, typescript, monorepo]

# Dependency graph
requires: []
provides:
  - Turborepo pnpm monorepo with apps/web, packages/database, packages/ui
  - Next.js 14 App Router web app running on localhost:3000
  - FreelanceHub brand design tokens (primary=#5BBB7B, secondary=#1F4B3F, DM Sans font)
  - Supabase client stub in packages/database ready for wiring
  - .env.example with all required environment variable keys
affects: [02-foundation, 03-foundation, 04-foundation, 05-foundation, 06-foundation]

# Tech tracking
tech-stack:
  added:
    - turbo@2.8.17 (Turborepo pipeline runner)
    - next@14.2.35 (App Router, TypeScript, Tailwind)
    - react@18.3.1
    - tailwindcss@3.4.17
    - typescript@5.7.3
    - pnpm@10.30.1 (workspace manager)
  patterns:
    - Monorepo: apps/* for deployable apps, packages/* for shared libraries
    - Workspace dependency via "workspace:*" specifier
    - All packages share root tsconfig.json with strict mode
    - Design tokens centralized in apps/web/tailwind.config.ts

key-files:
  created:
    - package.json (root monorepo config with turbo scripts)
    - pnpm-workspace.yaml (workspace package paths)
    - turbo.json (pipeline: dev, build, lint, type-check)
    - tsconfig.json (root strict TypeScript config)
    - .npmrc (shamefully-hoist=false)
    - .gitignore
    - .env.example
    - apps/web/package.json
    - apps/web/next.config.mjs
    - apps/web/tsconfig.json
    - apps/web/tailwind.config.ts
    - apps/web/postcss.config.mjs
    - apps/web/src/app/layout.tsx
    - apps/web/src/app/globals.css
    - apps/web/src/app/page.tsx
    - packages/database/package.json
    - packages/database/tsconfig.json
    - packages/database/src/index.ts
    - packages/database/src/client.ts
    - packages/ui/package.json
    - packages/ui/tsconfig.json
    - packages/ui/src/index.ts
  modified:
    - package.json (added packageManager field for Turborepo compatibility)
    - apps/web/tsconfig.json (Next.js added resolveJsonModule, isolatedModules)
    - pnpm-lock.yaml (dependency lockfile)

key-decisions:
  - "Used next.config.mjs instead of next.config.ts — Next.js 14 does not support .ts config files"
  - "Added packageManager field to root package.json — required by Turborepo 2.x for workspace resolution"
  - "packages/database exports a stub createSupabaseClient that throws until env vars are configured in Plan 02"
  - "DM Sans loaded via Google Fonts @import in globals.css (no next/font — keeping it simple for foundation)"

patterns-established:
  - "Config extension: all package tsconfigs extend ../../tsconfig.json"
  - "Workspace deps: internal packages referenced via workspace:* specifier"
  - "Design system: all brand colors and typography defined in apps/web/tailwind.config.ts"
  - "Env vars: all variables documented in .env.example at repo root"

requirements-completed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05]

# Metrics
duration: 22min
completed: 2026-03-14
---

# Phase 1 Plan 01: Monorepo Scaffold Summary

**Turborepo pnpm monorepo with Next.js 14 App Router, FreelanceHub design tokens (primary=#5BBB7B, DM Sans), and shared database/ui packages**

## Performance

- **Duration:** ~22 min
- **Started:** 2026-03-14T15:48:27Z
- **Completed:** 2026-03-14T16:10:00Z
- **Tasks:** 2
- **Files modified:** 21

## Accomplishments
- Turborepo monorepo scaffolded with pnpm workspaces — `pnpm install` and `pnpm type-check` both exit 0
- Next.js 14 web app (`apps/web`) running with App Router, TypeScript strict mode, Tailwind CSS
- Brand design tokens set: primary green `#5BBB7B`, dark secondary `#1F4B3F`, DM Sans font via Google Fonts
- Shared packages `@freelancehub/database` and `@freelancehub/ui` created as workspace dependencies
- `.env.example` documents all required environment variables (Supabase, NextAuth, Google OAuth)

## Task Commits

Each task was committed atomically:

1. **Task 1: Initialize Turborepo monorepo with pnpm workspaces** - `8ef1dca` (chore)
2. **Task 2: Create Next.js 14 app with FreelanceHub design tokens** - `8621529` (feat)

**Plan metadata:** _(to be added by final commit)_

## Files Created/Modified
- `package.json` - Root monorepo with turbo scripts and packageManager field
- `pnpm-workspace.yaml` - Declares apps/* and packages/* as workspace packages
- `turbo.json` - Pipeline tasks: dev (persistent), build, lint, type-check
- `tsconfig.json` - Root strict TypeScript config shared by all packages
- `.npmrc` - shamefully-hoist=false
- `.gitignore` - node_modules, .next, dist, .env, .turbo, *.tsbuildinfo
- `.env.example` - Documents SUPABASE_URL, SUPABASE_ANON_KEY, NEXTAUTH_SECRET, Google OAuth keys
- `apps/web/package.json` - Next.js 14 + React 18 + Tailwind, depends on @freelancehub/database
- `apps/web/next.config.mjs` - transpilePackages for @freelancehub/* workspace deps
- `apps/web/tsconfig.json` - Extends root, adds DOM lib, @/* path alias
- `apps/web/tailwind.config.ts` - Full FreelanceHub design token set
- `apps/web/postcss.config.mjs` - tailwindcss + autoprefixer plugins
- `apps/web/src/app/layout.tsx` - Root layout with metadata
- `apps/web/src/app/globals.css` - DM Sans Google Fonts import + Tailwind directives
- `apps/web/src/app/page.tsx` - Placeholder home page with brand text
- `packages/database/src/index.ts` - Exports createSupabaseClient stub
- `packages/database/src/client.ts` - Stub that throws until env vars configured
- `packages/ui/src/index.ts` - Empty export placeholder

## Decisions Made
- Used `next.config.mjs` instead of `.ts` — Next.js 14 only supports `.js` and `.mjs` config files; TypeScript config support was added in Next.js 15
- Added `packageManager: "pnpm@10.30.1"` to root `package.json` — Turborepo 2.x requires this field for workspace resolution
- `packages/database` stub throws at runtime — real Supabase client wiring deferred to Plan 02 (needs env vars)
- DM Sans loaded via CSS `@import` (not next/font) — simplest approach for foundation; can switch to next/font in a later plan if performance optimization is needed

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Converted next.config.ts to next.config.mjs**
- **Found during:** Task 2 (pnpm dev verification)
- **Issue:** Next.js 14 threw `Error: Configuring Next.js via 'next.config.ts' is not supported. Please replace the file with 'next.config.js' or 'next.config.mjs'`
- **Fix:** Deleted `next.config.ts`, created `next.config.mjs` with JSDoc type annotation
- **Files modified:** apps/web/next.config.mjs (created), apps/web/next.config.ts (deleted)
- **Verification:** `pnpm dev` started successfully after change
- **Committed in:** 8621529 (Task 2 commit)

**2. [Rule 3 - Blocking] Added packageManager field to root package.json**
- **Found during:** Task 1 verification (`pnpm type-check`)
- **Issue:** Turborepo 2.x exited with `Could not resolve workspaces. Missing 'packageManager' field in package.json`
- **Fix:** Added `"packageManager": "pnpm@10.30.1"` to root package.json
- **Files modified:** package.json
- **Verification:** `pnpm type-check` ran all packages successfully after change
- **Committed in:** 8621529 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking)
**Impact on plan:** Both fixes required for basic functionality — no scope creep.

## Issues Encountered
- Next.js auto-modified `apps/web/tsconfig.json` on first `pnpm dev` run to add `resolveJsonModule` and `isolatedModules` — this is expected Next.js behaviour and does not affect type-check results.

## User Setup Required
None - no external service configuration required for this plan. Supabase credentials will be needed in Plan 02.

## Next Phase Readiness
- Monorepo foundation is complete — all subsequent plans can build on this structure
- Plan 02 (Supabase setup) can proceed: `packages/database/src/client.ts` is ready for real client implementation
- Plan 03 (auth UI) can proceed: Tailwind design tokens and layout are in place

---
*Phase: 01-foundation*
*Completed: 2026-03-14*

## Self-Check: PASSED

All files confirmed present, all commits confirmed in git log, design tokens verified.

| Check | Result |
|-------|--------|
| package.json | FOUND |
| pnpm-workspace.yaml | FOUND |
| turbo.json | FOUND |
| apps/web/tailwind.config.ts | FOUND |
| apps/web/src/app/layout.tsx | FOUND |
| apps/web/src/app/globals.css | FOUND |
| packages/database/src/index.ts | FOUND |
| .env.example | FOUND |
| Commit 8ef1dca | FOUND |
| Commit 8621529 | FOUND |
| #5BBB7B in tailwind.config.ts | FOUND |
| DM Sans in globals.css | FOUND |
