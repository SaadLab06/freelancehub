---
phase: 01-foundation
plan: 02
subsystem: auth
tags: [supabase, postgresql, rls, nextjs, middleware, ssr, typescript, storage]

# Dependency graph
requires:
  - phase: 01-01
    provides: "Turborepo monorepo with packages/database stub and apps/web Next.js 14 app"
provides:
  - PostgreSQL migration with users, company_profiles, freelancer_profiles, skills tables + RLS policies
  - Supabase auth trigger that auto-creates public.users record with role on signup
  - Supabase Storage 'avatars' bucket (public reads, authenticated user-scoped uploads, 5MB, image types)
  - TypeScript types mirroring DB schema (Database, User, CompanyProfile, FreelancerProfile, Skill)
  - Real Supabase client factory in packages/database (createSupabaseClient, createSupabaseAdminClient)
  - Server/client/middleware Supabase helpers in apps/web/src/lib/supabase/
  - Next.js middleware protecting /company/* and /freelancer/* routes with role-based routing
affects: [03-foundation, 04-foundation, 05-foundation, 06-foundation, 07-foundation]

# Tech tracking
tech-stack:
  added:
    - "@supabase/supabase-js@^2.49.1 (Supabase client SDK for packages/database)"
    - "@supabase/ssr@^0.6.1 (SSR-safe Supabase client for Next.js apps/web)"
  patterns:
    - "Server Components: use apps/web/src/lib/supabase/server.ts createClient() — async, cookie-based"
    - "Client Components: use apps/web/src/lib/supabase/client.ts createClient() — browser client"
    - "Middleware: all requests pass through updateSession() for session refresh + route protection"
    - "Storage: user files organized under {userId}/filename in avatars bucket"
    - "Auth trigger: public.users auto-created from auth.users via handle_new_auth_user() trigger"

key-files:
  created:
    - supabase/migrations/20260314000001_auth_and_profiles.sql
    - packages/database/src/types.ts
    - apps/web/src/lib/supabase/client.ts
    - apps/web/src/lib/supabase/server.ts
    - apps/web/src/lib/supabase/middleware.ts
    - apps/web/middleware.ts
    - apps/web/.env.local (gitignored, placeholder values)
  modified:
    - packages/database/src/client.ts (replaced stub with real Supabase client)
    - packages/database/src/index.ts (added type exports)
    - packages/database/package.json (added @supabase/supabase-js dependency)
    - apps/web/package.json (added @supabase/ssr dependency)

key-decisions:
  - "Used @supabase/ssr for Next.js App Router — handles SSR cookie-based session refresh correctly"
  - "Added explicit CookieOptions type annotation to setAll callbacks — @supabase/ssr strict TypeScript requires this"
  - "Role check in middleware uses (data as { role: UserRole }) cast — Supabase query builder cannot infer narrow types from Database generic with .single()"
  - "Avatars bucket is public for reads — profile images and logos are meant to be publicly visible"
  - "Auth trigger uses COALESCE(raw_user_meta_data->>'role', 'freelancer') — defaults to freelancer when role not provided"

patterns-established:
  - "Supabase SSR pattern: createServerClient with cookie handlers in both server.ts and middleware.ts"
  - "RLS pattern: own-record access policy + public read policy for completed/verified profiles"
  - "Middleware pattern: updateSession called on every request, handles session refresh and route protection"
  - "Storage pattern: {userId}/ folder prefix enforced by RLS for user-scoped uploads"

requirements-completed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, COMP-01, FREE-01]

# Metrics
duration: 6min
completed: 2026-03-14
---

# Phase 1 Plan 02: Supabase Auth & Database Schema Summary

**Supabase PostgreSQL schema with users/company_profiles/freelancer_profiles + RLS policies, auth trigger, avatars Storage bucket, and Next.js SSR middleware protecting /company/* and /freelancer/* routes**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-03-14T15:57:20Z
- **Completed:** 2026-03-14T16:04:00Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- PostgreSQL migration defines 4 tables (users, company_profiles, freelancer_profiles, skills) with RLS policies enabling own-record access and public read for complete/verified profiles
- Auth trigger `handle_new_auth_user()` auto-creates `public.users` record with role from signup metadata on every Supabase auth signup
- Supabase Storage 'avatars' bucket created: public reads, authenticated user-scoped uploads (path must start with `{userId}/`), 5MB file size limit, image MIME types only
- TypeScript types in `packages/database/src/types.ts` mirror the SQL schema exactly; exported via `@freelancehub/database` workspace package
- Next.js middleware protects `/company/*` and `/freelancer/*` routes: unauthenticated users redirect to `/auth/login`, authenticated users are role-checked and redirected cross-role

## Task Commits

Each task was committed atomically:

1. **Task 1: Database schema migration, Storage bucket, and TypeScript types** - `2f0845f` (feat)
2. **Task 2: Supabase client helpers and Next.js route protection middleware** - `fd6d8d4` (feat)

**Plan metadata:** _(to be added by final commit)_

## Files Created/Modified
- `supabase/migrations/20260314000001_auth_and_profiles.sql` - Full DB schema: 4 tables, RLS policies, updated_at triggers, auth trigger, avatars Storage bucket with upload/read/delete policies
- `packages/database/src/types.ts` - TypeScript interfaces for all DB tables + Database generic type
- `packages/database/src/client.ts` - Real Supabase client (replaced stub) — `createSupabaseClient` and `createSupabaseAdminClient`
- `packages/database/src/index.ts` - Exports all types and client factories
- `packages/database/package.json` - Added `@supabase/supabase-js ^2.49.1`
- `apps/web/package.json` - Added `@supabase/ssr ^0.6.1`
- `apps/web/src/lib/supabase/client.ts` - Browser client for Client Components using `createBrowserClient`
- `apps/web/src/lib/supabase/server.ts` - Async server client for Server Components using `createServerClient` + Next.js cookies()
- `apps/web/src/lib/supabase/middleware.ts` - `updateSession()` with session refresh + role-based route protection
- `apps/web/middleware.ts` - Root middleware wiring `updateSession` with asset-exclusion matcher

## Database Tables Created

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `public.users` | Extends `auth.users`, stores role | id (FK → auth.users), email, role (company\|freelancer) |
| `public.company_profiles` | Company-specific profile | user_id, company_name, siret, slug, logo_url |
| `public.freelancer_profiles` | Freelancer-specific profile | user_id, full_name, username, skills[], availability |
| `public.skills` | Predefined skills reference list | name, category (25 seeds) |

## RLS Policies Implemented

| Table | Policy | Condition |
|-------|--------|-----------|
| users | Read own record | `auth.uid() = id` |
| users | Update own record | `auth.uid() = id` |
| company_profiles | Owner manages all | `auth.uid() = user_id` |
| company_profiles | Public reads complete profiles | `is_profile_complete = TRUE` |
| freelancer_profiles | Owner manages all | `auth.uid() = user_id` |
| freelancer_profiles | Public reads KYC-verified profiles | `is_kyc_verified = TRUE` |
| skills | Anyone reads | `TRUE` |
| storage.objects (avatars) | User uploads own folder | `bucket_id='avatars' AND foldername[1] = uid` |
| storage.objects (avatars) | User updates own folder | same |
| storage.objects (avatars) | User deletes own folder | same |
| storage.objects (avatars) | Public reads all | `bucket_id='avatars'` |

## Session Strategy

- Supabase SSR cookie-based sessions — access token (15min default) + refresh token (7-day default / 30-day with remember-me)
- `updateSession()` called on every request in Next.js middleware to refresh tokens transparently
- Server Components use async `createClient()` with `next/headers` cookies — read-only in Server Components (setAll wrapped in try/catch)
- Client Components use synchronous `createClient()` with `createBrowserClient`

## Route Protection Logic in Middleware

1. Unauthenticated user visits `/company/*` or `/freelancer/*` → redirect to `/auth/login`
2. Company user visits `/freelancer/*` → redirect to `/freelancer/dashboard`
3. Freelancer user visits `/company/*` → redirect to `/company/dashboard`
4. Authenticated user visits `/auth/*` (except `/auth/callback`) → redirect to role dashboard

## Supabase Storage: avatars Bucket

- **Bucket ID:** `avatars`
- **Public:** yes (CDN reads without auth)
- **File size limit:** 5MB (5242880 bytes)
- **Allowed MIME types:** `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- **Upload path:** must be `{userId}/{filename}` — enforced by RLS
- **Used by:** Plan 04 (company logo upload), Plan 05 (freelancer avatar upload)

## Decisions Made
- Used `@supabase/ssr` instead of manual cookie handling — the library handles SSR session refresh correctly for Next.js App Router
- Explicit `CookieOptions` type annotation in `setAll` callbacks — TypeScript strict mode requires it even though `@supabase/ssr` examples omit it
- Role check uses type cast `(data as { role: UserRole } | null)` — Supabase query builder cannot narrow return type from the `Database` generic when using `.select('role').single()`
- Avatars bucket set to `public: true` — profile images and company logos are meant to be publicly accessible via CDN URL
- `handle_new_auth_user()` trigger defaults `role` to `'freelancer'` — most users signing up will be freelancers; role can be overridden via `raw_user_meta_data`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed implicit `any` type errors in cookie handler callbacks**
- **Found during:** Task 2 (type-check verification)
- **Issue:** TypeScript strict mode rejected `setAll(cookiesToSet)` without explicit parameter type — `TS7006: Parameter 'cookiesToSet' implicitly has an 'any' type`
- **Fix:** Added `CookieOptions` import from `@supabase/ssr` and typed `cookiesToSet` as `{ name: string; value: string; options: CookieOptions }[]` in both `server.ts` and `middleware.ts`
- **Files modified:** `apps/web/src/lib/supabase/server.ts`, `apps/web/src/lib/supabase/middleware.ts`
- **Verification:** `pnpm type-check` exits 0 after fix
- **Committed in:** fd6d8d4 (Task 2 commit)

**2. [Rule 1 - Bug] Fixed `never` type on userData.role in middleware role checks**
- **Found during:** Task 2 (type-check verification)
- **Issue:** TypeScript resolved `.from('users').select('role').eq('id', user.id).single()` data as `never` — `TS2339: Property 'role' does not exist on type 'never'`
- **Fix:** Added explicit type cast `(data as { role: UserRole } | null)?.role` for all three role-check queries in middleware
- **Files modified:** `apps/web/src/lib/supabase/middleware.ts`
- **Verification:** `pnpm type-check` exits 0 after fix
- **Committed in:** fd6d8d4 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 1 - Bug fixes for TypeScript strict mode compliance)
**Impact on plan:** Both fixes required for type-check to pass. No behavior change, no scope creep.

## Issues Encountered
- None beyond the type errors noted in Deviations above

## User Setup Required

**External services require manual configuration before running the app.** Fill in `apps/web/.env.local` with real values from:

1. **Supabase Dashboard** → Project Settings → API:
   - `NEXT_PUBLIC_SUPABASE_URL` — Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon public key
   - `SUPABASE_SERVICE_ROLE_KEY` — service_role secret key

2. **Supabase Dashboard** → Authentication → Providers:
   - Enable **Email** provider (set OTP expiry to `3600` seconds for 1-hour password reset links)
   - Enable **Google OAuth** provider (requires Google Client ID + Secret from Google Cloud Console)

3. **Supabase Dashboard** → Authentication → URL Configuration:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback`

4. **Apply migration:** Run `npx supabase db push` (with Supabase CLI + env vars), or paste `supabase/migrations/20260314000001_auth_and_profiles.sql` into Supabase SQL Editor

## Next Phase Readiness
- Database schema and auth configuration are ready — Plans 03 (Auth UI), 04 (Company Profile), 05 (Freelancer Profile) can all proceed
- `apps/web/src/lib/supabase/server.ts` provides the `createClient()` for all Server Components
- `apps/web/src/lib/supabase/client.ts` provides the `createClient()` for all Client Components
- avatars Storage bucket is in the migration — Plans 04 and 05 can upload files immediately after migration is applied
- User must fill in `.env.local` and apply the migration before the app can authenticate users

---
*Phase: 01-foundation*
*Completed: 2026-03-14*

## Self-Check: PASSED

| Check | Result |
|-------|--------|
| supabase/migrations/20260314000001_auth_and_profiles.sql | FOUND |
| packages/database/src/types.ts | FOUND |
| packages/database/src/client.ts | FOUND |
| apps/web/src/lib/supabase/server.ts | FOUND |
| apps/web/src/lib/supabase/client.ts | FOUND |
| apps/web/src/lib/supabase/middleware.ts | FOUND |
| apps/web/middleware.ts | FOUND |
| .planning/phases/01-foundation/01-02-SUMMARY.md | FOUND |
| Commit 2f0845f | FOUND |
| Commit fd6d8d4 | FOUND |
