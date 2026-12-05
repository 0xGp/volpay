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
## Proof review → agent request

When a worker records a merged PR, the organiser proof desk shows the **full merge commit hash** (receipt SHA, or the recorded SHA if the receipt is not signed yet). **Pay bounty** calls the payout agent:

1. The agent binds the request to that merge commit and the assigned ENSv2 payee.
2. It writes a `payouts` row. Badge `waiting` until a Bloxchain transaction confirms. This path does **not** invent a tx hash and does **not** mark the task paid.
3. A raw `0x` payee is stored as `blocked`. Hard-fact failure, AI fail, or a SHA mismatch is refused.
4. There is no organiser reject button. **Rejected** is shown only when GitHub says the pull request was cancelled, deleted, or closed without a merge. That state clears the merge hash and does not pay.

Chain submit still needs `BLOXCHAIN_ACCOUNT_ADDRESS`, `BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY`, and `SEPOLIA_RPC_URL`. Those are empty in the current environment, so a successful click stays **waiting**.

- Status: agent request from proof review is live in Postgres; on-chain submit is not wired
