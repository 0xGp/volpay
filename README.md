# Volpay

> A contributor **market board** for event volunteers, DAO contributors, and security/bug-bounty work: list → tag-match claim → assign ENSv2 → verify proof → payout **request** through a ParticleCS (Bloxchain) governed account that can only pay listed workers.

**Repo:** [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay)  
**Partner prizes:** ENS + ParticleCS. Uniswap is not in this submission ([ADR 009](docs/decisions/009-uniswap-treasury-fund.md) superseded).

**Status:** live Postgres market board (free-typed tags, max 3; worker **Take over** on tag overlap), signed receipts, GitHub hard facts / PR watch, and a payout **request** are in the app. Matching is **rules-based** (no LLM). The checklist is not a live model call yet. On-chain allow and block still need the Bloxchain account. ETHGlobal Agentic Markets, due **Sun 6 Dec 2026, 18:00 WAT**.

How AI is used, and the five judging categories: [submission info](docs/operations/submission-info.md), [judging stand](docs/operations/judging-stand.md). Market feature: [docs/features/market-board.md](docs/features/market-board.md) ([ADR 010](docs/decisions/010-marketplace-matching.md)).

**Stack (accepted):** one Next.js (App Router) full-stack app — route groups, API route handlers and server actions — PostgreSQL with Drizzle, deploy on Vercel. See [docs/decisions/001-stack.md](docs/decisions/001-stack.md).

## Start here

| If you are… | Read |
|---|---|
| An AI coding agent | [AGENTS.md](AGENTS.md) first, then [docs/SCOPE.md](docs/SCOPE.md) |
| Godspower (owner) | [docs/NEEDS.md](docs/NEEDS.md) (what you must set up), then [docs/SCOPE.md](docs/SCOPE.md) |
| Contributing / PRs | [CONTRIBUTING.md](CONTRIBUTING.md) (Conventional Commits + PR rules) |
| Looking for the design | [docs/architecture.md](docs/architecture.md), [docs/diagrams/](docs/diagrams/README.md) |
| Looking for research | [docs/research/](docs/research/README.md) |

## Folder map

| Folder | What goes there |
|---|---|
| [app/](app/README.md) | The Next.js app: organiser and worker route groups, and `app/api` route handlers |
| [lib/](lib/README.md) | Domain logic, one folder per domain (tasks, proofs, verification, payouts, …) |
| [db/](db/README.md) | Drizzle schema docs and migrations |
| [blockchain/](blockchain/README.md) | ENSv2 names and records, Bloxchain governed account setup, optional Solidity |
| [agents/](agents/README.md) | Runtime and build agents: supervisor, organiser, proof-verifier, payout |
| [test/](test/README.md) | Test specs per feature and per migration |
| [deploy/](deploy/README.md) | Vercel / live demo notes |
| [scripts/](scripts/README.md) | Helper scripts: local, production, shared lib |
| [docs/](docs/README.md) | All documentation: research, diagrams, UI, ADRs, questions, workflow, scope |

## Root files

| File | What it is |
|---|---|
| [AGENTS.md](AGENTS.md) | Agent entry point: rules, decisions already made, working agreement |
| [compose.yaml](compose.yaml) | Local PostgreSQL only (not wired yet) |
| [.env.example](.env.example) | Placeholder variable names only, no secrets |
| [FEEDBACK.md](FEEDBACK.md) | Placeholder for the ParticleCS prize feedback file |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branch, commit, and PR standards |

## Core loop (short)

1. Organiser connects GitHub, **lists** a bounty on the market board (checklist, bounty, repo/issue, up to **3 typed tags**). Assignee optional at create.
2. Worker sets skill tags → **Take over** (agent claims tag overlaps) or manual claim → organiser **Assign** → exclusive GitHub↔ENSv2 payee.
3. After assign, worker agent **watches GitHub** for the human’s PR (or human enters PR #). Worker submits proof: signed check-in **or** a **signed structured GitHub proof receipt** — a PR URL alone is not proof.
4. Code checks hard facts, then the AI proof-verifier checks the checklist (GitHub: on the merge commit).
5. Small + hard-proof + listed worker: the payout agent signs a payout request.
6. The Bloxchain account pays the listed worker, reverts for an unknown payee, or holds big payouts for the organiser.
