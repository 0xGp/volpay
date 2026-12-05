# lib/tasks

Create and assign tasks, checklists, bounties, proof type, worker ENS name.

## Live

| File | Role |
|---|---|
| [`tasks.ts`](tasks.ts) | Postgres create/list/get/update via Drizzle |
| [`tasks.selftest.ts`](tasks.selftest.ts) | DB self-test |

API: `GET/POST /api/tasks`, `GET/PATCH /api/tasks/[id]`.

UI boards (organiser, worker, public) read live tasks. Create-task posts to `/api/tasks`.
