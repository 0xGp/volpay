# Phase 02 — Functionality: GitHub search → exclusive ENSv2 assign → notify

**Status:** Accepted — **UI mock on create-task**; live GitHub API / DB map still Phase 02 functionality.  
**Owner ask:** 5 Dec 2026 — search GitHub users in-app when assigning a task; map to org ENSv2; exclusive binding; notify when worker connects GitHub. Import repo before create.

**Still choice A (assigned):** organiser picks the person. This is **not** an open apply / claim marketplace ([open-questions parking lot](../questions/open-questions.md)).

## Problem this solves

Organisers know people via GitHub, not raw ENS strings. MVP create-task types `workerEns` by hand. Phase 02 makes assignment: **search GitHub → pick row → bind unique org ENSv2 → notify when that GitHub connects.**

## Target flow

```text
Create task (github_security_pr)
  → Organiser searches GitHub users (in-app)
  → Dropdown: [avatar | login / display name]
  → Map selection → org auto-generates ENSv2 payee `{githubLogin}.{parent}` (e.g. tunde-dev.volpay.eth)
  → Binding is exclusive: that ENS (and that GitHub login) cannot be assigned to someone else
  → Task saved with workerEns + githubLogin
  → When that user Connects GitHub on /worker → assignment notification fires
```

## UI (create task)

| Element | Behaviour |
|---|---|
| Search input | Debounced 300ms; opens dropdown immediately with skeleton while fetching |
| Dropdown row | Avatar left, `@login` + display name right (after load) |
| On select | Auto payee read-only: `@login → {login}.{ENS_PARENT_NAME}` (never free-typed) |
| Conflict | If GitHub or ENS already bound to another worker → block assign + reason |
| Fallback | Keep manual ENS field for check-in / edge cases |

## Data rules (exclusive map)

| Key | Rule |
|---|---|
| `githubLogin` → `workerEns` | **1:1** auto `{githubLogin}.{ENS_PARENT_NAME}` (default `volpay.eth`) |
| `workerEns` → `githubLogin` | **1:1** — cannot reuse ENS for another GitHub user |
| Payee | Always ENSv2 resolve of auto `workerEns`, never GitHub or a hand-typed name |
| Allowlist | Resolved address must be on Bloxchain payee list (existing money rules) |

Store mapping in DB (Drizzle): e.g. `worker_identities(github_login unique, ens_name unique, address, …)`.

## Notifications

| When | What |
|---|---|
| Task assigned + worker **already** connected GitHub | Push / in-app bell immediately |
| Task assigned + worker **not** connected yet | Pending; on **Connect GitHub** match `login` → deliver assignment notification |
| Wrong GitHub account | No notify for that task (login must match binding) |

## APIs / modules (when building)

| Piece | Where |
|---|---|
| GitHub user search | Server route + [research 06](../research/06-github-org-bounty-proof/README.md) token/App |
| Identity map CRUD | `lib/workers` |
| Create task assign | `lib/tasks` + `app/organiser/tasks/new` |
| Connect GitHub + notify | Worker settings / OAuth callback + `lib` notifications |
| Tests | Search dropdown, exclusive bind conflict, notify-on-connect |

## Out of this phase

- Open apply / workers browsing unassigned issues to claim  
- Auto-mint ENSv2 subname on first hire (optional later; demo may pre-create subnames)  
- Paying to GitHub identity instead of ENS  

## Relation to MVP UI-first

| Now (UI mock) | Live functionality later |
|---|---|
| **Import repo** button → success chip with repo name → unlock form | Live GitHub App / OAuth import |
| Search GitHub fixtures → dropdown avatar + name → exclusive ENSv2 | Live GitHub user search API |
| Toast + `session-store` queue: notify now vs when Connect GitHub | Real notification delivery |
| Mock identities in `lib/mock/data.ts`; live desk state in `lib/mock/session-store.ts` | Drizzle `worker_identities` 1:1 |

UI mock routes: `app/organiser/tasks/new/page.tsx` (create+assign), `/worker` + settings (Connect → bell), shared `useMockSession` on organiser/worker/board/nav.

Do **not** treat Phase 02 as replacing SCOPE demo acceptance (ENS resolve, allow/block, signed receipt).
