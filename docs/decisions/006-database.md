# ADR 006: Database

**Status:** Proposed (tooling follows accepted ADR 001)

## Decision

PostgreSQL, accessed with **Drizzle ORM**. Schema draft in [../../db/schema.md](../../db/schema.md); migrations in [../../db/migrations/](../../db/migrations/README.md); ERD in [../diagrams/data-model-erd.md](../diagrams/data-model-erd.md).

Local dev: `compose.yaml` (Postgres 16). Hosted: a Vercel-friendly Postgres (Vercel Postgres or Neon — choose at deploy time).

## Consequences

- Source of truth for payout status is the chain; the DB stores a copy plus off-chain data (proofs, AI verdicts). The DB must never show "paid" before the tx is confirmed (linearizability).
