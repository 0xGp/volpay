# 03: Agent spend safety

## Problem

Giving an AI / payout agent the treasury key is risky: one bad decision or stolen key can drain it.

Related: [ADR 003](../../decisions/003-bloxchain-governed-account.md), [features/payouts.md](../../features/payouts.md), [agents/payout-agent/ROLE.md](../../../agents/payout-agent/ROLE.md), [08-uniswap-bloxchain-treasury](../08-uniswap-bloxchain-treasury/README.md).

Official: [How governed operations work](https://docs.bloxchain.app/introduction/how-it-works), [Allowlists](https://docs.bloxchain.app/platform-guide/policies/allowlists).

## Several levels that protect the payout agent

Volpay stacks **layers**. The agent only operates inside the inner layers; outer layers stop a bad request from becoming money out.

### Level 1 — Identity & roles (who may act)

| Role | Address | May | Must never |
|---|---|---|---|
| **Owner** | Organiser | Configure roles, allowlists, approve delayed requests | Be the agent key |
| **Broadcaster** | Relay | Submit meta-txs, pay gas | Approve policy / change allowlists |
| **Recovery** | Backup | Emergency ownership path | Be the agent key |
| **AGENT_REQUESTER** (custom) | Payout agent | **Request** a payout only | Own / Broadcast / Recover / edit lists |

Flat RBAC: no role inheritance. Agent holds **only** requester bits on the payout selectors the Owner grants.

### Level 2 — Allowlists (where money may go)

| List | Controls | Volpay use |
|---|---|---|
| **Allowed payees** | Attached-payment / payout destinations | Worker addresses from ENSv2 resolve |
| **Allowed recipients** | Native transfers | Usually unused for ERC-20 payouts |
| **Allowed contracts** | Token + function (e.g. `transfer`) | Payout ERC-20; optional Uniswap router (path F only) |

Empty list = **deny all**. No wildcard. Unlisted worker → **on-chain revert** (demo block).

### Level 3 — Execution paths (how a request settles)

| Path | Behaviour | Volpay use |
|---|---|---|
| **One signature** | Requester signs request+approve; Broadcaster submits; no wait | **Small** auto-pay after hard facts + AI PASS |
| **Signed approval** | Request on-chain; approver signs off-chain; Broadcaster submits | Optional organiser approve without paying gas |
| **Delayed release** | Timelock; cancellable; then Owner/approver settles | **Big** bounty = review-before-settle |

### Level 4 — Off-chain gates (before the agent even signs)

| Gate | Rule |
|---|---|
| Hard facts | Signature, SHA/merge, ENS match, not paid before |
| AI checklist | PASS required for auto-pay; UNSURE → organiser |
| Amount threshold | Small → Level 3 one-sign; big → Level 3 delayed |
| ENS resolve | Pay **only** resolved address of assigned `workerEns` |

### Level 5 — Fund vs pay (Uniswap stays outside the agent)

| Concern | Who | Agent? |
|---|---|---|
| Fund / convert into treasury | Organiser EOA + Uniswap (recipient = BasicAccount) | **No** |
| Request payout | AGENT_REQUESTER | **Yes** |
| Submit + gas | Broadcaster | **No** (relay) |

Do **not** grant the agent Universal Router `execute` — guard is largely target+selector ([research 08](../08-uniswap-bloxchain-treasury/README.md)).

### Level 6 — On-chain record (after)

Request → (wait) → approve/execute → **History**. Attached payment settles in the same tx or the whole request reverts. Audit log stores: proof + AI verdict + swap tx (if any) + payout tx.

## What Bloxchain does **not** give you

- No built-in daily / per-payment amount cap (threshold is off-chain or delayed path).
- Whitelisting `transfer` alone does not constrain recipient — **payee list** does.
- UI “block” is not a prize demo — only an **on-chain** reject counts.

## What it means for the build

1. Payout agent = **AGENT_REQUESTER** only ([ROLE](../../../agents/payout-agent/ROLE.md)).
2. Workers on **Allowed payees**; payout token on **Allowed contracts**.
3. Small = one-sign; big = delayed + organiser.
4. Demo: one allow + one block (Level 2), preferably after a Uniswap fund (Level 5).
5. Never put Owner/Broadcaster/Recovery keys in the agent process.
