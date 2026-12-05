# app/

The single Next.js (App Router) application. Organiser and worker screens share this app and one Vercel deploy.

| Folder | What goes there |
|---|---|
| [(organiser)/](<(organiser)/README.md>) | Organiser route group: tasks, proofs, reviews, payouts, ENS lookup, audit log |
| [(worker)/](<(worker)/README.md>) | Worker route group: my tasks, submit proof, my payouts, my ENS name |
| [api/](api/README.md) | Route handlers (`app/api/*`). Server actions can live next to the pages that use them |

Mock UI lives under `app/organiser/*` and `app/worker/*` (plus landing `/`). Domain logic belongs in `lib/<domain>/`; temporary mock data in `lib/mock/`.
