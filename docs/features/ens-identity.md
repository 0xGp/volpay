# Feature: ens-identity

ENSv2 on Sepolia: parent `volpay.eth`, worker subnames (`amaka.`, `tunde.`) and payout agent (`payout.`) as **resolver records**. Worker `addr` is the payout address; agent gets ENSIP-26 `agent-context` + `agent-endpoint[web]`. Payout path resolves the worker ENS at pay time (not hard-coded).

## Profile vs payee (UI-first)

| Layer | What it is | Used for |
|---|---|---|
| **GitHub profile** | `githubLogin` + avatar | Boards, navbar, “who is working” |
| **Personal / legacy ENS** | Optional label (e.g. `tunde.eth`) — user-facing “ENSv1” | Display only |
| **Central ENSv2** | `*.volpay.eth` assigned on the task (`workerEns`) | **Only** Bloxchain payee resolve |

Task **titles** differ per bounty; many tasks map to **one** assigned ENSv2 payee. Personal ENS never receives payout.

**Phase 02:** exclusive **GitHub login ↔ org ENSv2** map when assigning; payee is **auto** `{githubLogin}.{ENS_PARENT_NAME}` (read-only on create-task; cannot reuse ENS for another GitHub user) — [../phases/02-functionality-github-ens-assign.md](../phases/02-functionality-github-ens-assign.md).

**MVP UI:** `getEnsProfile` / `profileLabelForEns` in `lib/mock/data.ts`. Live Sepolia later uses ENSIP-12 `avatar` on the ENSv2 name.

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 002](../decisions/002-ensv2-sepolia.md)
- Research: [../research/04-identity-ens/README.md](../research/04-identity-ens/README.md)
- Module: `lib/workers`; UI-first: `components/ui/avatar.tsx`, `components/ui/task-card.tsx`
- Tests: [../../test/features/ens.spec.md](../../test/features/ens.spec.md); `npx --yes tsx lib/mock/ens-profile.selftest.ts`
## Organiser live link (one Connect modal)

One **Connect** button (navbar, board, settings, create-task) opens a multi-step modal:

1. **GitHub** — OAuth with `state=organiser:connect`. Callback returns to the desk with `?connect=1` and the modal reopens mid-flow (syncing → wallet).
2. **Wallet** — EIP-1193 browser wallet; auto-switch to Sepolia. Address is remembered for link.
3. **Link ENS** — short syncing pulse. **Organiser:** reverse-resolve ENS from the wallet address (required) and bind that name to the connected GitHub (`DELETE /api/identity/link` clears the prior link + GitHub session). **Worker:** always `{githubLogin}.{ENS_PARENT_NAME}`. Stores exclusive 1:1 map with wallet as `payout_address`.
4. **Done** — shows `@github` + wallet ENS (navbar secondary line too).

**Reset:** Organiser Log out calls `DELETE /api/identity/link` (clears DB link + GitHub cookie + wallet session). Connect again: GitHub → wallet → search ENS on address → link to GitHub.

**Worker Connect** — GitHub → **payout wallet** (no personal ENS). Links `payout_address` under org payee `{login}.{parent}` in Postgres and caches the address in `localStorage`. Next visit: if GitHub session + stored payout exist, Connect opens on **done** (no wallet re-prompt). Desk **Connect GitHub** uses the same modal (not GitHub-only OAuth).

**Balance vs pay:** Bloxchain pays the **live ENS resolve** of `{login}.{parent}`. The worker desk USDC chip follows that resolved address. If Connect linked a different wallet than the on-chain ENS `addr`, the UI warns (`payeeMismatch`) — rewrite the subname to the linked wallet (organiser assign / Resolve on-chain) so they match.

**Worker profile chrome** — navbar, settings, and desk profile show **truncated connected wallet** (`0x1234…abcd`) only. They do **not** show `{login}.volpay.eth`. Org payee ENS stays an assign/pay-time label for the organiser.

**Worker wallet popover** — avatar panel shows **live** Sepolia address + ETH (+ payout token when `NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS` is set) via `GET /api/wallet/balance`. Actions are one row, two columns: **Open wallet** (Sepolia explorer) | **Log out**. No “Payments received” button.

**Session reset** — Log out calls `DELETE /api/identity/link` (DB row + GitHub cookie + wallet session). `/api/workers/me` no longer upserts identity on poll, so a cleared session stays cleared until Connect again.

**On-chain** — `/api/ens/resolve` uses `SEPOLIA_RPC_URL` + viem. Create-task assign first checks whether `{login}.{parent}` already resolves: if yes → **On-chain · active** (no rewrite). If unresolved, organiser signs Permissioned Resolver `setAddress` to the **worker’s linked wallet**. If the worker has not linked a wallet yet and the name is unset, assign stays idle with retry (**Resolve on-chain**) — not a failed write.

Settings: `/organiser/settings` (status + Connect). Lookup: `/organiser/ens`.

- Status: Connect modal + live identity link + Sepolia resolve; parent registration still owner action on sepolia.app.ens.domains
