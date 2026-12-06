# Feature: payouts

Payout agent signs; relay submits; Bloxchain account pays listed worker or reverts. Worker address comes from **ENSv2 resolve** (from the assigned task / receipt `workerEns`), not from Uniswap, not from personal/legacy ENS, and not from a pasted GitHub URL.

Runs after hard facts on check-in **or** GitHub **proof receipt**, then ENS payee + fund cover, then **Bloxchain governance** allowlist. AI checklist is **not** a money gate (owner 6 Dec 2026) — [verification.md](verification.md), [ADR 004](../decisions/004-ai-verification-layers.md).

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
| Organiser | `/organiser/fund` | Live Particle account token balance plus this organiser's credited bounty fund. Deposit amount is read from the transfer, not typed |
| Organiser | `/organiser/proofs/[id]` | Live payout-agent steps. Signs once when the proof passes and this organiser's fund covers the bounty |
| Organiser | `/organiser/payouts` | **This organiser’s ENS fund only** (allowed / waiting / blocked). Other organisers’ payouts are hidden. Wallet (`/organiser/fund`) opens this with **View payouts** |
| Worker | `/worker/tasks/[id]` | The same steps, read only, including payment confirmed |
| Worker | `/worker/payouts` | Rows for their payee ENS, with a **From** column (`organiserEns`). Ada and Bola can both pay the same worker; each row names who funded it |

**Separate organisers:** each Connect organiser has their own ENS. Deposits and spend are isolated by `tasks.organiserEns` / `organiser_deposits`. Worker payee stays `{login}.volpay.eth` (one address on chain); the UI separates **who paid** (organiser ENS), not a second worker subname per organiser. `GET /api/payouts?organiserEns=` filters the organiser desk.

Worker USDC chips read the **ENS-resolved payee address** (where Bloxchain sent the token), not only the linked Connect wallet. If those differ, the desk shows a mismatch warning. `/api/workers/me` returns `ensResolvedAddress`, `balanceAddress`, and `payeeMismatch`.

Sepolia tx hashes are clickable everywhere they appear: payout tables, proof desk, desk notifications, Agent CLI, and toasts (`TxHashLink` / `TxHashText` → Etherscan).

- Scope: see [../SCOPE.md](../SCOPE.md)
- Module: `lib/payouts`; UI: `app/organiser/payouts`, `app/worker/payouts` (from `/api/payouts` + `/api/workers/me`, not mock $90)
- Tests: [../../test/features/payouts.spec.md](../../test/features/payouts.spec.md); `lib/mock/worker-flow.selftest.ts`
## Proof review → agent request

When a worker records a merged PR, the organiser proof desk shows the **full merge commit hash** (receipt SHA, or the recorded SHA if the receipt is not signed yet). The payout agent poller (`components/payout/payout-agent-rail.tsx`) still checks the task and the payout every four seconds. The eight-step intro is not shown.

1. It still watches the bounty, the signed receipt, hard facts, and the payout rules in code.
2. On the organiser desk (`mode="run"`) it signs once when hard facts pass, the payee is an ENS name, fund covers, and a GitHub bounty is merged — then ParticleCS Guard settles or reverts. The worker desk does not request.
3. It writes a `payouts` row. Badge `waiting` until a Bloxchain transaction confirms. This path does **not** invent a tx hash and does **not** mark the task paid.
4. A raw `0x` payee is stored as `blocked`. Hard-fact failure, AI fail, a SHA mismatch, or a shortfall in **that organiser's** fund is refused. Another organiser's deposit is never spent.
5. **Successful** is a payout row with badge allowed and a Sepolia hash. A mined revert is **blocked**. A request with no hash stays **waiting**.
6. There is no organiser reject button. **Rejected** is shown only when GitHub says the pull request was cancelled, deleted, or closed without a merge. That state clears the merge hash and does not pay.

**Pay bounty** is still there if the automatic request is refused. While the agent (or a manual click) is submitting, the button shows **Paying…** and stays disabled.

Chain submit needs relay keys **and** Organiser Settings → Agents: **Payout agent** On + **Particle Guard** On (`lib/agents/modes.ts`). Keys: `SEPOLIA_RPC_URL`, `BLOXCHAIN_ACCOUNT_ADDRESS`, agent + broadcaster keys, payout token. When armed, `requestAgentPayout` submits via `lib/bloxchain/submit-payout.ts`. If toggles or keys are off, the request stays **waiting** with no hash.

- Status: the hidden poller, the request path, and relay submit are wired. A confirmed Sepolia payout is NOT VERIFIED until a live transaction hash exists for a funded bounty.
