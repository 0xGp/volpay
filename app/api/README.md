# app/api

Next.js route handlers for the product API. Keep handlers thin: parse the request, call `lib/<domain>/`, return JSON. No business rules in the route file.

| Group | Status |
|---|---|
| [github/](github/README.md) | Live — PR snapshot + user search (fixture or `GITHUB_TOKEN`) |
| tasks, proofs, workers, notifications | Live — Postgres when `DATABASE_URL` set |
| verification, payouts, ens, health | Planned |
