# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

FreelanceHub — a freelance marketplace platform connecting French businesses with KYC-verified Maghreb freelancers. Built with Next.js 14, Drizzle ORM, Supabase Auth, and AWS S3. Product requirements are documented in `FreelanceHub_PRD_v2.0.docx`.

---

## Architecture (Hybrid Stack)

FreelanceHub uses a hybrid architecture combining Drizzle ORM with Supabase services:

- **Data access**: Drizzle ORM (`packages/database`) — all queries go through typed query functions in `packages/database/src/queries/`
- **Auth**: Supabase Auth via `@supabase/ssr` — session managed in middleware, `getCurrentUser()` helper in `apps/web/src/lib/auth/session.ts`
- **Authorization**: Supabase RLS policies (defense-in-depth) — Drizzle queries use direct pg.Pool connection which bypasses RLS; RLS guards the Supabase client used only for auth and Meilisearch reindex
- **Storage**: AWS S3 via `@freelancehub/storage` package — public files served through CloudFront CDN, private KYC docs via presigned URLs
- **Database**: Supabase-hosted PostgreSQL — Drizzle connects via pg.Pool, schema defined in `packages/database/src/schema/`
- **Search**: Meilisearch (optional) with Supabase ILIKE fallback

### Key packages
- `packages/database` — Drizzle schema, types, query functions, pg.Pool client
- `packages/storage` — S3 upload, delete, presign, public URL helpers
- `apps/web` — Next.js 14 App Router frontend + API routes

---

## Custom Agents (`.claude/agents/`)

14 specialized sub-agents are defined here. Use them via the Agent tool:

| Agent | Trigger |
|-------|---------|
| `project-supervisor-orchestrator` | Multi-step workflows requiring sequential agent coordination |
| `fullstack-developer` | Features spanning DB + API + frontend together |
| `database-architect` | New schema design or major structural changes |
| `database-optimization` | Query performance, indexing, explain plans |
| `backend-architect` | API design, service boundaries, middleware |
| `supabase-schema-architect` | Supabase migrations, RLS policies, PostgreSQL specifics |
| `devops-engineer` | CI/CD, deployment scripts, infrastructure |
| `git-flow-manager` | Branching strategy, merge conflicts, release flow |
| `documentation-expert` | Technical docs, changelogs, API references |
| `performance-engineer` | Bundle size, render performance, profiling |
| `product-strategist` | Feature prioritization, PRD analysis |
| `research-orchestrator` | Multi-source technical research coordination |
| `architect-review` | Architecture decisions review before implementation |
| `technical-researcher` | Deep-dive into specific technical topics |
