# Feature: tasks (market board)

Organiser creates a task with checklist, **proof type** (`signed_check_in` \| `github_security_pr`), fixed bounty, optional repo/issue, and up to **3 free-typed market tags**. Checklist paste accepts `Item A / Item B / Merged PR` and formats **one item per line** (`lib/tasks/checklist-format.ts`); bare path slashes like `/api/session` stay intact.

- **Market path (ADR 010):** list without assignee → workers claim (Take over on tag overlap, or manual) → organiser assigns exclusive GitHub↔ENSv2 payee. See [market-board.md](market-board.md).
- Event path: volunteer check-in (`signed_check_in`) — thin second path for demo criterion.
- Developer path (**core narrative**): GitHub security / bug-bounty; binds `repo` / `issue` for receipt verification.

Matching is **not** open pay-anyone. Pay still requires assign → ENS → Bloxchain. Severity platforms remain out of scope — [../questions/open-questions.md](../questions/open-questions.md).

**Live (Postgres + GitHub):** create-task can **List on market** (tags required if open) or assign now — **human organiser only**, even when the payout/worker agent is On. If GitHub is already connected, `/organiser/tasks/new` hides Connect and you just search/pick a repo. `GET /api/github/repos` lists organiser OAuth / `GITHUB_TOKEN` repos only (no fixture seed list — paste `owner/name` if empty). Creating the listing issue (`POST /api/github/issues`) uses **only the connected organiser’s OAuth** (any linked GitHub user, on repos they can write) — not server `GITHUB_TOKEN`. If create fails with 401, Log out and Connect again as organiser (`repo` scope). Clear demo DB junk with `npx --yes tsx scripts/clear-seed-data.ts`. `POST /api/tasks` persists `tags` + nullable `workerEns`. Card / profile skeletons (`components/ui/skeleton.tsx`) + optimistic pin still apply. Worker Connect + skill tags → Take over (`POST /api/workers/me/takeover`). Assign via claim inbox. Import repo + optional user search → auto payee `{githubLogin}.{ENS_PARENT_NAME}` when assigning. Submit `POST /api/proofs` runs live hard facts — [../phases/02-functionality-github-ens-assign.md](../phases/02-functionality-github-ens-assign.md) (assign map still used at assign time).

GitHub proof for the task is a **signed structured receipt**, not a PR URL — [proofs.md](proofs.md).

## Three views

| View | Route | Who | Can do |
|---|---|---|---|
| Public eye (guest) | `/board` | Anyone | Read-only market: titles, tags, GitHub avatars, ENSv2 payee when assigned |
| Organiser | `/organiser` | Owner | List tasks, claim inbox Assign/Decline, review proofs, fund, payouts |
| Worker (dev desk) | `/worker` | Connected GitHub | Skill tags → Take over / claim → PR watch → sign receipt → **Payouts** |

### Dashboard KPI row

Organiser, worker, and public boards each show **three StatCards in one row** (`sm:grid-cols-3`).

### Masonry below the KPI row

Under that row, cards pack in a Pinterest layout (`components/ui/masonry.tsx`).

| View | Arrangement |
|---|---|
| Organiser | GitHub connect, **claim inbox**, validation intro, status lanes, security-PR review cards |
| Worker | Profile, **Take over**, wallet, pending claims, assignment pins (no duplicate listed-bounties column) |
| Public board | Guest note plus status lanes |

### Identity on cards

- Listed: `market · listed` + tags  
- Assigned: `@githubLogin` + `pay → {workerEns}`  

- Scope: [../SCOPE.md](../SCOPE.md), [ADR 008](../decisions/008-github-security-bounty-proof.md), [ADR 010](../decisions/010-marketplace-matching.md)
- Module: `lib/tasks`, `lib/claims`, `lib/market/tags`; UI: `app/organiser`, `app/worker`, `app/board`
- Tests: [../../test/features/tasks.spec.md](../../test/features/tasks.spec.md), [../../test/features/market-board.spec.md](../../test/features/market-board.spec.md); `lib/tasks/tasks.selftest.ts`; `lib/claims/claims.selftest.ts`; `lib/market/tags.selftest.ts`
- Status: live market list/claim/assign + typed tags + Take over on `dev`
