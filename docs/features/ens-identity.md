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
2. **Wallet** — EIP-1193 browser wallet; Volpay auto-switches to Sepolia (`wallet_switchEthereumChain` / add chain if missing). Address is remembered for link.
3. **Link ENS** — short syncing pulse. **Organiser** uses the primary ENS already on the wallet (Sepolia reverse resolve, e.g. `volpay.eth`); falls back to `{githubLogin}.{ENS_PARENT_NAME}` only if the wallet has no name. **Worker** always uses the generated org payee. Stores an exclusive 1:1 map with the wallet as `payout_address`.
4. **Done** — shows `@github` + that ENS name (navbar secondary line too).

**Return visit:** Log out clears cookie + wallet session. Connect again → GitHub OAuth → if the exclusive link already exists in Postgres, the modal advances to **Done** and shows GitHub + ENS immediately.

**On-chain** — `/api/ens/resolve` uses `SEPOLIA_RPC_URL` + viem. Until the name is registered on Sepolia ENS, Volpay still keeps the exclusive link; the lookup page shows unresolved.

Settings: `/organiser/settings` (status + Connect). Lookup: `/organiser/ens`.

- Status: Connect modal + live identity link + Sepolia resolve; parent registration still owner action on sepolia.app.ens.domains
