# Feature: AI agents (hackathon theme)

Volpay’s demo story is **agents that match, verify, and request pay** — not a DEX, not open pay-anyone, and not an AI that writes the worker’s PR.

Submission copy for judges: [submission info](../operations/submission-info.md) and [judging stand](../operations/judging-stand.md). **Market matching** uses **rules-based tags** (no LLM) — [market-board.md](market-board.md). The checklist is **not** a live model call yet. Failed hard facts force FAIL. When facts pass and the client sends no verdict, `POST /api/proofs` stores a scripted UNSURE. The payout agent in `lib/payouts/decide.ts` is deterministic code: it requests, it does not call a model, and it refuses a FAIL checklist.

## Agents in the product path

| Agent | Runs when | Does | Must never |
|---|---|---|---|
| **Worker agent (match)** | Human sets tags + **Take over** | Claim open listings with tag overlap (max 2/day, max 2 unresolved); later poll GitHub for PRs | Pay; invent ENS; skip organiser assign; exceed capacity |
| **Proof-verifier** | After hard facts on a submitted proof | AI checklist → pass / fail / unsure + reasons | Move money; skip hard facts |
| **Payout agent** | Auto-pay rules pass, or organiser **Pay bounty** | Resolve worker ENS; sign AGENT_REQUESTER payout **request** | Hold Owner/Broadcaster; pay unlisted; call Uniswap |

**Agent CLI (top-right):** both desks get the same SquareTerminal dropdown. Flip **On** in the CLI (or Profile / Settings). Submitting a proof (or filing a payout request) **auto-wakes** the organiser payout agent so the CLI goes active and streams review / settle lines. Worker streams match / PR watch / proof; organiser streams claims / assignment / proof / payout. Tx hashes in notifications and payout tables are Sepolia explorer links.

Relay (Broadcaster) submits the signed request. **Bloxchain** allowlist is the final on-chain gate. **ENS** is how the payee address is chosen.

## What is *not* an agent in MVP

- Organiser list task / accept claim — **human** (organiser-agent vet is optional UI later)
- Worker fix + merge PR — **human** (agent watches / PR # fallback)
- Skills matching via OpenAI — **out**; rules tags only
- Treasury funding — **human deposit** into Bloxchain (no Uniswap required)

## Partner prizes (current)

- **ENS** — identity / resolve payee  
- **ParticleCS (Bloxchain)** — governed account, agent requester role, allow/block  

Uniswap is out of the demo target ([ADR 009](../decisions/009-uniswap-treasury-fund.md) superseded).

## Flow

```text
Human organiser lists bounty + tags
        ↓
Worker agent Take over (tag match) → organiser Assign ENS
        ↓
Worker agent watches PR / human merges + signs receipt
        ↓
Hard facts (code)
        ↓
Proof-verifier agent (AI checklist — model not wired yet)
        ↓
Payout agent signs request
        ↓
Relay → Bloxchain allowlist → ENS-resolved payee
```

- Roles: [agents/proof-verifier-agent/ROLE.md](../../agents/proof-verifier-agent/ROLE.md), [agents/payout-agent/ROLE.md](../../agents/payout-agent/ROLE.md)
- Layers: [ADR 004](../decisions/004-ai-verification-layers.md)
- Scope: [SCOPE.md](../SCOPE.md)
