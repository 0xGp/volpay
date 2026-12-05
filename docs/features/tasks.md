# Feature: tasks

Organiser creates a task with checklist, **proof type** (`signed_check_in` \| `github_security_pr`), fixed bounty, and **assigned worker ENSv2** name.

- Event path: volunteer check-in tasks (`signed_check_in`) — thin second path for demo criterion.
- Developer path (**core narrative**): organiser mock-connects GitHub; creates security / bug-bounty from issue/PR; binds `repo` / `issue` for receipt verification; assigns worker ENSv2.

Not an open marketplace: worker is assigned at create (owner choice A). Open claim marketplace is parked — [../questions/open-questions.md](../questions/open-questions.md).

**Live (Postgres + GitHub):** **Save live task** creates the GitHub issue (`POST /api/github/issues`) then saves the task with `#N` (`POST /api/tasks`) — button shows a saving loader (issue → task), then routes to `/organiser`. The board shows a skeleton while reloading and merges the new task optimistically (`lib/live/optimistic-task.ts`) until `/api/tasks` confirms it. Shared board for organiser / worker / public. Worker Connect upserts `workers`. Import repo + **search users** → **auto payee** `{githubLogin}.{ENS_PARENT_NAME}`. Submit `POST /api/proofs` runs live hard facts — [../phases/02-functionality-github-ens-assign.md](../phases/02-functionality-github-ens-assign.md).

**Session mock wire:** `lib/mock/session-store.ts` holds live tasks + pending assignment notifies. Organiser create → queues notify for `@tunde-dev` until worker **Connect GitHub** on `/worker` or settings → bell delivers assignment → worker can open the task and proceed. Seeded `data.ts` stays the baseline; session grows in the browser tab.

**Live import (organiser OAuth):** after Connect on the organiser desk (scopes include `repo`), create-task loads `GET /api/github/repos` and lists repos they own / can access — not only the fixture `0xGp/volpay` pair. Without Connect, fixture repos + paste `owner/name` still work.

GitHub proof for the task is a **signed structured receipt**, not a PR URL — [proofs.md](proofs.md).

## Three views (UI-first)

| View | Route | Who | Can do |
|---|---|---|---|
| Public eye (guest) | `/board` | Anyone | Read-only board: task titles, GitHub profile avatars, ENSv2 payee line, bounties |
| Organiser | `/organiser` | Owner | Connect GitHub org, assign ENSv2, review/validate proofs, fund, payouts |
| Worker (dev desk) | `/worker` | Assigned ENS (`tunde-dev.volpay.eth`) | Connect GitHub → notify → start agent → PR + sign SHA → **Payouts** table |

### Dashboard KPI row

Organiser, worker, and public boards each show **three StatCards in one row** (`sm:grid-cols-3`).

### Masonry below the KPI row

Under that row, cards pack in a Pinterest layout (`components/ui/masonry.tsx`): one column on small screens, two from `sm`, **three from `lg`**. Pins keep their own height (`break-inside: avoid`).

| View | Arrangement |
|---|---|
| Organiser | Mixed pins: GitHub connect, validation intro, status lanes, and security-PR review cards interleaved so lane height and receipt height stagger |
| Worker | Personal feed: profile pin, wallet pin (USDC mark + **Send** mock funds), then one bounty pin per assignment (checklist length changes the height) |
| Public board | Guest note plus the four status lanes; the extra lane packs under the three-column row |

### Identity on cards

- Profile line: `@githubLogin` + avatar  
- Payout line: `pay → {workerEns}` (ENSv2)  
- Optional personal ENS chip (display only)

The desk bar stays white and fixed while the main column scrolls. Every button with a black fill uses white text, in light and in dark.

Navbar: avatar (wallet / identity popover) + notification bell (organiser + worker). The organiser identity panel puts **Open Wallet** and **Payouts** side by side in two columns. Dialogs are solid white cards (opaque in light and dark): worker wallet shows **USDC mark**, balance, and **Send** (mock amount → ENS/address); notifications are rows with a kind icon, date, and unread mark. Opening either dialog blurs the page and pops the panel. Moving the pointer onto the blur, clicking it, or pressing Escape closes the dialog and clears the blur.

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 008](../decisions/008-github-security-bounty-proof.md)
- Module: `lib/tasks`; UI-first: `app/organiser`, `app/worker`, `app/board`, `lib/mock/data.ts`, `lib/mock/session-store.ts`
- Tests: [../../test/features/tasks.spec.md](../../test/features/tasks.spec.md); `lib/mock/worker-flow.selftest.ts`; `lib/mock/session-store.selftest.ts`
- Status: UI-first GitHub desks + session assign→Connect→notify wire; wire to `lib/tasks` pending
