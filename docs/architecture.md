# Architecture

Organiser / worker / public boards read **live Postgres tasks** (`/api/tasks`). Create-task and Submit proof write to DB. GitHub Connect persists worker identity. Mock UI fixtures remain for seeded demos (`tsk_02`). Mock receipt helpers still live in `lib/mock/` for signature fixtures.

## Parts

| Part | Where it runs | Job |
|---|---|---|
| Public board (`app/board`) | Off-chain, Vercel | Guest / public eye: 3 KPI cards; read-only board (GitHub profile + ENSv2 payee; no claim/bid) |
| Organiser UI (`app/organiser`) | Off-chain, Vercel | Connect GitHub org, 3 KPI cards, assign ENSv2, proof **validation debate**, payouts, ENS lookup, audit; top-left avatar + notifications |
| Worker UI (`app/worker`) | Off-chain, same Vercel app | GitHub profile, 3 KPI cards, human PR pipeline (PR # → auto merge SHA), **`/worker/payouts`** payments table, wallet popover. Thin check-in path still available for volunteer tasks |
| Route handlers and server actions (`app/api/*`) | Off-chain, same Next.js app | HTTP and form actions for tasks, proofs, verification, payouts |
| Domain logic (`lib/<domain>/`) | Server-side in the Next.js app | Tasks, proofs, verification, payouts, **swaps** (Uniswap fund), workers, audit log. PostgreSQL via Drizzle |
| Mock proof verify (`lib/mock/verify-proof.ts`) | Dev / UI-first | Hard-fact + mock signature checks for structured GitHub receipts |
| Proof-verifier agent | Off-chain (AI) | **Hackathon theme agent #1:** checklist verdict (pass / fail / unsure + reasons) on merge commit / check-in |
| Payout agent | Off-chain | **Hackathon theme agent #2:** signs payout requests with AGENT_REQUESTER only (never treasury Owner) |
| Relay | Off-chain server (or a route used only by the relay) | Broadcaster: submits signed requests, pays gas. Cannot approve |
| Bloxchain governed account | On-chain (Sepolia) | Holds funds. Checks role, allowlist and review rules (ParticleCS prize) |
| ENSv2 names | On-chain (Sepolia) | Worker and agent identity; resolves worker name to payout address (ENS prize) |

## Proof → verify → pay (GitHub path)

```text
Organiser mock-connects GitHub → creates bounty from issue/PR → assigns worker ENS
        ↓
Worker signs structured receipt (repo, prNumber, mergeCommitSha, issue, workerEns, taskId)
        ↓
Hard facts: signature · merged · SHA · repo/issue bind · ENS resolve · not paid before
        ↓
AI checklist on merge commit (ADR 004 layer 2)
        ↓
Auto-pay or organiser review → payout agent request → relay → Bloxchain allowlist (layer 3)
```

A PR **URL is not proof**. See [features/proofs.md](features/proofs.md) and [ADR 008](decisions/008-github-security-bounty-proof.md).

## On-chain vs off-chain

- **On-chain:** Bloxchain account (roles, gates, allowlists), payout transactions, ENSv2 registry and resolver records, optional check-in attestation (only if needed).
- **Off-chain:** task board, proofs (check-in + **signed GitHub receipts** + hard checks), AI verdict, Uniswap swap calldata build, signed meta-transactions, relay, audit log.
- **Treasury fund:** direct deposit into Bloxchain (Uniswap optional/historical — [ADR 009](decisions/009-uniswap-treasury-fund.md) superseded). Payee always ENS + Bloxchain allowlist.

## Domain modules (`lib/`)

tasks, proofs, verification, payouts, swaps, workers (identity), organisers, agents, audit-log, health, observability. See [reference/module-map.md](reference/module-map.md).

## Payout decision table

| Hard facts | AI verdict | Bounty | Worker listed? | Result |
|---|---|---|---|---|
| All pass | pass | small | yes | Auto-pay: agent signs, relay submits |
| All pass | unsure | any | yes | Organiser review |
| Any fails | any | any | any | No payout; logged |
| All pass | pass | big | yes | Review-before-settle: organiser approves |
| any | any | any | no | Blocked on-chain (revert) |

"Small" and "big" thresholds are an open question: [questions/open-questions.md](questions/open-questions.md). Bloxchain itself has no documented per-payment amount cap, so the threshold check is off-chain in `lib/payouts` unless a custom contract is added (optional, out of scope for MVP).

## Diagrams

See [diagrams/](diagrams/README.md).
