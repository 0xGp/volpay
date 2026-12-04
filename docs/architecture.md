# Architecture (planned, no code yet)

## Parts

| Part | Where it runs | Job |
|---|---|---|
| Organiser UI (Next.js route group `app/(organiser)`) | Off-chain, Vercel | Post tasks, review proofs, approve big payouts, ENS lookup, audit log view |
| Worker UI (Next.js route group `app/(worker)`) | Off-chain, same Vercel app | See assigned tasks, submit proof (`signed_check_in` or `github_security_pr`) |
| Route handlers and server actions (`app/api/*`) | Off-chain, same Next.js app | HTTP and form actions for tasks, proofs, verification, payouts |
| Domain logic (`lib/<domain>/`) | Server-side in the Next.js app | Tasks, proofs, verification, payouts, workers, audit log. PostgreSQL via Drizzle |
| Proof-verifier agent | Off-chain | AI checklist verdict (pass / fail / unsure + reasons) |
| Payout agent | Off-chain | Signs payout requests with AGENT_REQUESTER key |
| Relay | Off-chain server (or a route used only by the relay) | Broadcaster: submits signed requests, pays gas. Cannot approve |
| Bloxchain governed account | On-chain (Sepolia) | Holds funds. Checks role, allowlist and review rules |
| ENSv2 names | On-chain (Sepolia) | Worker and agent identity; resolves worker name to payout address |

## On-chain vs off-chain

- **On-chain:** Bloxchain account (roles, gates, allowlists), payout transactions, ENSv2 registry and resolver records, optional check-in attestation (only if needed).
- **Off-chain:** task board, proofs (check-in + GitHub PR checks), fact checks, AI verdict, signed meta-transactions, relay, audit log.

## Domain modules (`lib/`)

tasks, proofs, verification, payouts, workers (identity), organisers, agents, audit-log, health, observability. See [reference/module-map.md](reference/module-map.md).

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
