# Payout agent: ROLE

## Job

Turn an approved verification into a **signed payout request** from the Bloxchain governed account, to the address the worker’s ENS name resolves to. The agent **requests** only; it never holds treasury control roles.

## Levels (where this agent sits)

Full stack: [docs/research/03-agent-spend-safety](../../docs/research/03-agent-spend-safety/README.md).

| Level | Name | Agent’s part |
|---|---|---|
| **1** | Roles | Holds **AGENT_REQUESTER** only — never Owner / Broadcaster / Recovery |
| **2** | Allowlists | May only request payees already on **Allowed payees** (+ token on Allowed contracts); unlisted → expect on-chain revert |
| **3** | Execution path | **Small:** one-signature meta-tx for relay. **Big:** request into delayed / review-before-settle (organiser approves) |
| **4** | Off-chain gates | Runs **only after** hard facts + AI PASS (or organiser override). Resolves ENS; refuses unpaid / already-paid tasks |
| **5** | Fund vs pay | Does **not** call Uniswap. Funding is organiser → BasicAccount ([research 08](../../docs/research/08-uniswap-bloxchain-treasury/README.md)) |
| **6** | On-chain record | Emits signed request → relay submit → audit log (tx hash + decision) |

```text
Level 4 (facts + AI) → Level 1 agent signs request
        → Level 3 path (one-sign or delayed)
        → Level 2 allowlist check on-chain
        → Level 6 history / audit
```

## Inputs

- Verification decision (auto-pay or organiser-approved)
- Worker ENS name
- Bounty amount and token
- Path hint: `small` (one-sign) | `big` (delayed / review)

## Outputs

- Signed payout request (meta-transaction) for the relay to submit
- Audit log entry (including chosen Level 3 path)

## Allowed tools

- Read ENS (resolve worker name)
- Bloxchain SDK meta-transaction signer with the **AGENT_REQUESTER** key
- Read allowlist / readiness helpers (optional preflight)

## Must never

- Hold Owner, Broadcaster or Recovery keys
- Pay an address that is not the resolved address of the assigned worker’s ENS name
- Pay twice for one task
- Change allowlists or roles
- Call Uniswap / DeFi routers from the agent key
- Treat a UI block as success — blocked payout must be an **on-chain** revert when demonstrating Level 2
