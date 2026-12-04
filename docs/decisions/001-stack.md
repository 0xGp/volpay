# ADR 001: Stack

**Status:** Accepted (owner decision, 4 Dec 2026): **Next.js only** (no separate backend framework).

## History

An earlier proposal, written to mirror stacc-bot conventions, was a Next.js frontend plus a NestJS modular monolith with PostgreSQL and TypeORM. The owner chose a **Next.js (App Router) full-stack** app instead, with no NestJS service.

## Decision

- **One Next.js app** at the repo root (`app/`), using the App Router.
- Organiser and worker UIs are **route groups** in the same app: `app/(organiser)/` and `app/(worker)/`. They are not separate apps. Separation into two apps would add two deploys for no gain in a 2.5-day solo hackathon.
- Backend surface: **Route handlers** in `app/api/*` and **server actions**. Domain logic lives in `lib/<domain>/` (tasks, proofs, verification, payouts, workers, organisers, agents, audit-log, health, observability).
- Database: **PostgreSQL**, accessed with **Drizzle ORM**. Schema and migrations live in `db/`.
- Chain access: **viem** (the Bloxchain SDK uses viem clients).
- Hosting: **Vercel** for the live demo (ENS prize needs a working live demo link). Local Postgres via `compose.yaml`.
- Tests: `test/features/*.spec.ts` and `test/migrations/*.spec.ts` (specs in markdown until code exists).

## Why Drizzle (not Prisma)

- Lighter for a short hackathon: TypeScript schema in one place, SQL-like queries, no required client generate step (Prisma needs `prisma generate` in every install and on Vercel).
- Migrations are plain SQL through drizzle-kit, easy to review and to test.
- Enough for this small schema (see `db/schema.md`). Prisma remains a fine tool; Drizzle is the simpler option here.

## Consequences

- Vercel can host the whole product as one project.
- `compose.yaml` only runs Postgres locally.
- Do not add a second HTTP server unless the owner agrees.
