# lib/tasks

Live market tasks: list (nullable `workerEns`), optional tags, assign, checklist, bounty, proof type.

## Live

| File | Role |
|---|---|
| [`tasks.ts`](tasks.ts) | Postgres create/list/market/assign/get/update via Drizzle |
| [`tasks.selftest.ts`](tasks.selftest.ts) | DB self-test (assigned + listed + tags) |

Related: [`lib/claims`](../claims/claims.ts) (claim / Take over), [`lib/market/tags`](../market/tags.ts).

API: `GET/POST /api/tasks` (`?market=listed`), `GET/PATCH /api/tasks/[id]`, claims + watch-prs under `/api/tasks/[id]/…`.

UI boards (organiser, worker, public) read live tasks. Create-task posts to `/api/tasks`.
