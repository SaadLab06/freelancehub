---
phase: 11-storage-migration
plan: "01"
subsystem: storage
tags: [aws-s3, cloudfront, file-upload, monorepo-package]
dependency_graph:
  requires: []
  provides: [storage-package, s3-upload, s3-presign, s3-delete, cloudfront-url]
  affects: [apps/web]
tech_stack:
  added: ["@aws-sdk/client-s3@^3.787.0", "@aws-sdk/s3-request-presigner@^3.787.0"]
  patterns: [lazy-singleton-proxy, barrel-exports, workspace-package]
key_files:
  created:
    - packages/storage/package.json
    - packages/storage/tsconfig.json
    - packages/storage/src/client.ts
    - packages/storage/src/upload.ts
    - packages/storage/src/presign.ts
    - packages/storage/src/delete.ts
    - packages/storage/src/url.ts
    - packages/storage/src/index.ts
  modified:
    - apps/web/package.json
    - pnpm-lock.yaml
decisions:
  - "Lazy singleton S3Client via Proxy — env vars read at runtime, not module load time, avoiding issues in edge runtimes"
  - "deleteFiles silently ignores NoSuchKey/NotFound errors — matches previous Supabase storage.remove() silent-ignore behavior"
  - "getPublicUrl is a pure string construction (no API call) — CloudFront serves all public files, no signed URL needed"
  - "packages/* glob in pnpm-workspace.yaml auto-detects packages/storage — no root package.json change needed"
metrics:
  duration_minutes: 3
  tasks_completed: 2
  tasks_total: 2
  files_created: 8
  files_modified: 2
  completed_date: "2026-03-15"
---

# Phase 11 Plan 01: Storage Package Summary

**One-liner:** AWS S3 storage abstraction package with CloudFront URL generation, presigned URLs, and batch deletion using the AWS SDK v3.

---

## What Was Built

The `@freelancehub/storage` package (`packages/storage/`) provides a shared storage abstraction for all upload API routes. It replaces Supabase Storage with AWS S3 + CloudFront. Public files get permanent CloudFront CDN URLs; private files get time-limited presigned URLs.

### Package Structure

```
packages/storage/
  package.json          — @freelancehub/storage, AWS SDK v3 deps
  tsconfig.json         — extends root tsconfig.json
  src/
    client.ts           — lazy S3Client singleton + S3_BUCKETS constant
    upload.ts           — uploadFile() via PutObjectCommand
    url.ts              — getPublicUrl() returns CloudFront URL (pure string)
    presign.ts          — getPresignedUrl() via GetObjectCommand + s3-request-presigner
    delete.ts           — deleteFiles() handles 0/1/n keys, ignores not-found
    index.ts            — barrel export of all functions + types
```

### Exported API

| Export | Type | Purpose |
|--------|------|---------|
| `s3Client` | `S3Client` (proxy) | Lazy singleton S3 client |
| `S3_BUCKETS` | `const` | Maps `public`/`private` to bucket env var values |
| `uploadFile(params)` | `Promise<void>` | PutObject to S3 |
| `getPublicUrl(key)` | `string` | CloudFront CDN URL construction |
| `getPresignedUrl(params)` | `Promise<string>` | Signed GetObject URL (1h default) |
| `deleteFiles(params)` | `Promise<void>` | Single or batch S3 deletion |

### Required Environment Variables

| Var | Purpose |
|-----|---------|
| `AWS_ACCESS_KEY_ID` | IAM user credentials |
| `AWS_SECRET_ACCESS_KEY` | IAM user credentials |
| `AWS_REGION` | S3 bucket region |
| `S3_BUCKET_PUBLIC` | Public bucket (avatars, logos, portfolio) |
| `S3_BUCKET_PRIVATE` | Private bucket (KYC documents) |
| `CLOUDFRONT_DOMAIN` | CloudFront distribution domain (e.g., d1234.cloudfront.net) |

---

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create @freelancehub/storage package with S3 client and all storage helpers | 5ea9c30 | 8 new files |
| 2 | Register storage package in monorepo and add as web app dependency | b24d2df | apps/web/package.json, pnpm-lock.yaml |

---

## Verification Results

- `packages/storage/src/` contains all 6 source files (client, upload, presign, delete, url, index)
- `cd packages/storage && npx tsc --noEmit` — PASS (no errors)
- `pnpm build` from project root — PASS (1 task successful, 0 errors)
- `pnpm ls --filter @freelancehub/web` shows `@freelancehub/storage@link:../../packages/storage`

---

## Deviations from Plan

### Auto-fixed Issues

None — plan executed exactly as written.

### Notes

- The root `package.json` did not need modification. The `pnpm-workspace.yaml` already uses `packages/*` glob which auto-includes `packages/storage`.
- The `s3Client` export uses a JavaScript `Proxy` to provide lazy initialization — env vars are resolved on first method call rather than at module import time. This prevents failures in environments where env vars are not available at import time (e.g., during build).

---

## Self-Check: PASSED

Files verified:
- packages/storage/package.json — FOUND
- packages/storage/tsconfig.json — FOUND
- packages/storage/src/client.ts — FOUND
- packages/storage/src/upload.ts — FOUND
- packages/storage/src/presign.ts — FOUND
- packages/storage/src/delete.ts — FOUND
- packages/storage/src/url.ts — FOUND
- packages/storage/src/index.ts — FOUND
- apps/web/package.json — FOUND (updated with @freelancehub/storage)

Commits verified:
- 5ea9c30 — FOUND (feat: create @freelancehub/storage package)
- b24d2df — FOUND (feat: register in monorepo)
