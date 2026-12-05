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
## Organiser live link (GitHub → wallet → ENS)

1. **Connect GitHub** (OAuth cookie).
2. **Connect wallet** (browser EIP-1193, Sepolia).
3. **Link ENS** — Volpay generates `{githubLogin}.{ENS_PARENT_NAME}` and stores an exclusive 1:1 map with the wallet as `payout_address`. Nobody else can claim that GitHub or that ENS in the product.
4. **On-chain** — `/api/ens/resolve` uses `SEPOLIA_RPC_URL` + viem. Until the name is registered on Sepolia ENS, Volpay still keeps the exclusive link; the lookup page shows unresolved.

Settings: `/organiser/settings`. Lookup: `/organiser/ens`.

Profile **Log out** (avatar menu) clears the GitHub Connect cookie and the browser wallet session. The navbar then shows **Not connected** (no mock organiser fallback). The exclusive ENS↔GitHub map in Postgres stays so the name cannot be stolen.

- Status: live identity link + Sepolia resolve wired; parent registration still owner action on sepolia.app.ens.domains
