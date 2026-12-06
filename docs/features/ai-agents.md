# Feature: AI agents (hackathon theme)

Volpay’s demo story is **agents that verify and request pay** — not a DEX, not an open marketplace, and not an AI that writes the worker’s PR.

Submission copy for judges: [submission info](../operations/submission-info.md) and [judging stand](../operations/judging-stand.md). The checklist is **not** a live model call yet. Failed hard facts force FAIL. When facts pass and the client sends no verdict, `POST /api/proofs` stores a scripted UNSURE. The payout agent in `lib/payouts/decide.ts` is deterministic code: it requests, it does not call a model, and it refuses a FAIL checklist.

## Agents in the money path

| Agent | Runs when | Does | Must never |
|---|---|---|---|
| **Proof-verifier** | After hard facts on a submitted proof | AI checklist → pass / fail / unsure + reasons | Move money; skip hard facts |
| **Payout agent** | Auto-pay rules pass, or organiser **Pay bounty** | Resolve worker ENS; sign AGENT_REQUESTER payout **request** | Hold Owner/Broadcaster; pay unlisted; call Uniswap |

Relay (Broadcaster) submits the signed request. **Bloxchain** allowlist is the final on-chain gate. **ENS** is how the payee address is chosen.

## What is *not* an agent in MVP

- Organiser create-task / assign — **human**
- Worker fix + merge PR — **human** (enter PR # → auto merge SHA)
- Treasury funding — **human deposit** into Bloxchain (no Uniswap required)

## Partner prizes (current)

- **ENS** — identity / resolve payee  
- **ParticleCS (Bloxchain)** — governed account, agent requester role, allow/block  

Uniswap is out of the demo target ([ADR 009](../decisions/009-uniswap-treasury-fund.md) superseded).

## Flow

```text
Human organiser assigns bounty
        ↓
Human worker merges PR + signs receipt
        ↓
Hard facts (code)
        ↓
Proof-verifier agent (AI)
        ↓
Payout agent signs request
        ↓
Relay → Bloxchain allowlist → ENS-resolved payee
```

- Roles: [agents/proof-verifier-agent/ROLE.md](../../agents/proof-verifier-agent/ROLE.md), [agents/payout-agent/ROLE.md](../../agents/payout-agent/ROLE.md)
- Layers: [ADR 004](../decisions/004-ai-verification-layers.md)
- Scope: [SCOPE.md](../SCOPE.md)
