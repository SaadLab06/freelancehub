---
phase: 11-storage-migration
plan: "02"
subsystem: api-routes
tags: [storage, s3, migration, api-routes, cloudfront]
dependency_graph:
  requires: [11-01]
  provides: [storage-migration-complete]
  affects: [apps/web/src/app/api]
tech_stack:
  added: []
  patterns: [s3-upload-pattern, s3-presigned-url-pattern, s3-delete-pattern]
key_files:
  modified:
    - apps/web/src/app/api/freelancer/avatar-upload/route.ts
    - apps/web/src/app/api/company/logo-upload/route.ts
    - apps/web/src/app/api/freelancer/portfolio/upload/route.ts
    - apps/web/src/app/api/kyc/upload-document/route.ts
    - apps/web/src/app/api/admin/kyc/[id]/documents/route.ts
    - apps/web/src/app/api/freelancer/portfolio/[id]/route.ts
decisions:
  - "Full S3 key (with prefix) stored as storage_path — clean forward-going consistency; existing Supabase records will fail S3 delete gracefully (deleteFiles silently ignores missing keys)"
  - "portfolio/[id] delete uses storage_path directly as S3 key — upload route now stores full key (portfolio/{userId}/{projectId}/{file})"
  - "KYC upload error handling: uploadFile throws on S3 error (no error object to check) — let exception propagate naturally"
metrics:
  duration_seconds: 226
  tasks_completed: 2
  files_modified: 6
  completed_date: "2026-03-15"
---

# Phase 11 Plan 02: API Route Storage Migration Summary

**One-liner:** Migrated all 6 file-handling API routes from Supabase Storage adminClient to @freelancehub/storage (S3), with CloudFront CDN URLs for public files and presigned URLs for private KYC documents.

---

## What Was Built

All 6 API routes that previously used Supabase Storage admin client are now fully migrated to AWS S3 via `@freelancehub/storage`. Zero `@supabase/supabase-js` imports remain in any API route file.

### Task 1: Public Upload Routes (avatar, logo, portfolio)

**Commit:** `651e7cb`

| Route | S3 Key Pattern | Bucket |
|-------|---------------|--------|
| `avatar-upload` | `avatars/{userId}/avatar.{ext}` | public |
| `logo-upload` | `avatars/{userId}/company-logo.{ext}` | public |
| `portfolio/upload` | `portfolio/{userId}/{projectId}/{ts}-{name}` | public |

All three routes:
- Import `uploadFile, getPublicUrl, deleteFiles` from `@freelancehub/storage`
- Convert `File.arrayBuffer()` to `Buffer` for S3 upload
- Return CloudFront CDN URLs via `getPublicUrl(key)`
- Pre-delete pattern preserved for avatar and logo (same behavior as Supabase)
- Portfolio upload stores the full S3 key as `storage_path` in the database

### Task 2: Private Upload, Presigned URLs, and Delete

**Commit:** `7e1613a`

**KYC upload** (`kyc/upload-document`):
- S3 key: `kyc/{userId}/{documentType}.{ext}`
- Uploads to private bucket — no public URL returned
- `storage_path` in DB = full S3 key

**Admin KYC document viewer** (`admin/kyc/[id]/documents`):
- Replaced `adminClient.storage.createSignedUrl()` with `getPresignedUrl({ bucket: 'private', key, expiresIn: 3600 })`
- Wrapped in try/catch, returns empty string on error (matches prior behavior)

**Portfolio delete** (`portfolio/[id]` PUT and DELETE):
- `storage_path` in DB now holds the full S3 key (set by new upload route)
- `deleteFiles({ bucket: 'public', keys: storagePaths })` — no prefix prepending needed

---

## Verification Results

```
grep -rn "@supabase/supabase-js" apps/web/src/app/api/ → 0 matches ✓
grep -rn "adminClient" apps/web/src/app/api/ → 0 matches ✓
grep -rn "@freelancehub/storage" apps/web/src/app/api/ → 6 matches (one per route file) ✓
pnpm build → ✓ Compiled successfully (26s, 0 errors) ✓
```

---

## Decisions Made

1. **Full S3 key as storage_path** — New uploads store the complete S3 key (including bucket-level prefix like `portfolio/`, `avatars/`, `kyc/`) as `storage_path`. This means deletions can use `storage_path` directly as the S3 key — clean and consistent going forward. Existing DB records from Supabase era that lack the prefix will produce a NoSuchKey error on S3, which `deleteFiles` silently ignores.

2. **Portfolio delete uses storage_path directly** — Since the upload route now stores the full key, the delete route passes `storagePaths` directly to `deleteFiles` without any prefix manipulation.

3. **KYC error propagation** — `uploadFile` throws on S3 error (no `{ error }` return object like Supabase). The route lets the exception propagate naturally to return a 500.

---

## Deviations from Plan

None — plan executed exactly as written. The plan's "WAIT — check if storage_path includes prefix" section was resolved correctly: the upload route stores the full S3 key, so the delete route uses it directly.

---

## Self-Check

Files exist:
- `apps/web/src/app/api/freelancer/avatar-upload/route.ts` — FOUND
- `apps/web/src/app/api/company/logo-upload/route.ts` — FOUND
- `apps/web/src/app/api/freelancer/portfolio/upload/route.ts` — FOUND
- `apps/web/src/app/api/kyc/upload-document/route.ts` — FOUND
- `apps/web/src/app/api/admin/kyc/[id]/documents/route.ts` — FOUND
- `apps/web/src/app/api/freelancer/portfolio/[id]/route.ts` — FOUND

Commits exist:
- `651e7cb` — feat(11-02): migrate public upload routes
- `7e1613a` — feat(11-02): migrate private upload, presigned URL, and portfolio delete

## Self-Check: PASSED
