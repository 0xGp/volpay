# Feature: payouts

Payout agent signs; relay submits; Bloxchain account pays listed worker or reverts. Worker address comes from **ENSv2 resolve** (from the assigned task / receipt `workerEns`), not from Uniswap, not from personal/legacy ENS, and not from a pasted GitHub URL.

Runs only after verification layers pass (or organiser approves): hard facts on check-in **or** GitHub **proof receipt**, then AI checklist / validation debate, then allowlist — [verification.md](verification.md), [ADR 004](../decisions/004-ai-verification-layers.md).

Treasury may be funded/converted via [swaps](swaps.md) (Uniswap) first — [ADR 009](../decisions/009-uniswap-treasury-fund.md).

## Agent spend levels (Bloxchain)

The payout agent is gated by six levels (roles → allowlists → execution path → off-chain gates → fund-vs-pay → on-chain record). Full map: [research/03-agent-spend-safety](../research/03-agent-spend-safety/README.md). Agent ROLE: [agents/payout-agent/ROLE.md](../../agents/payout-agent/ROLE.md).

| Path | When | Who settles |
|---|---|---|
| One signature | Small bounty + hard facts + AI PASS | Agent signs; relay submits |
| Delayed / review | Big bounty or organiser hold | Agent requests; Owner approves after wait |
| On-chain block | Payee not on Allowed payees | Request reverts (demo requirement) |

## UI

| Role | Route | Shows |
|---|---|---|
| Organiser | `/organiser/payouts` | All treasury payouts (allowed / waiting / blocked). Wallet (`/organiser/fund`) opens this with a **View payouts (allow / block)** button |
| Worker | `/worker/payouts` | Payments **received** for their ENSv2 payee only |

- Scope: see [../SCOPE.md](../SCOPE.md)
- Module: `lib/payouts`; UI-first: `app/organiser/payouts`, `app/worker/payouts`, `lib/mock/data.ts` (`getPayoutsForWorker`)
- Tests: [../../test/features/payouts.spec.md](../../test/features/payouts.spec.md); `lib/mock/worker-flow.selftest.ts`
- Status: UI-first payout tables; production `lib/payouts` pending
