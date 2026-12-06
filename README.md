# Volpay

> An AI payout agent that pays event volunteers, DAO contributors, and developers on assigned security/bug-bounty tasks — only after checking proof, and only through a ParticleCS (Bloxchain) governed account that can only pay listed workers.

**Repo:** [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay)  
**Partner prizes:** ENS + ParticleCS. Uniswap is not in this submission ([ADR 009](docs/decisions/009-uniswap-treasury-fund.md) superseded).

**Status:** organiser and worker desks, signed receipts, GitHub hard facts, and a payout **request** are in the app. The checklist is not a live model call yet. On-chain allow and block still need the Bloxchain account. ETHGlobal Agentic Markets, due **Sun 6 Dec 2026, 18:00 WAT**.

How AI is used, and the five judging categories: [submission info](docs/operations/submission-info.md), [judging stand](docs/operations/judging-stand.md).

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

1. Organiser mock-connects a GitHub repo, posts a task with checklist + fixed bounty, assigned to a worker's ENS name (e.g. `amaka.volpay.eth` or `tunde.volpay.eth`).
2. Worker submits proof: a signed check-in code **or** a **signed structured GitHub proof receipt** (repo, PR #, merge SHA, issue, worker ENS, task id) — a PR URL alone is not proof (photos/links → organiser review only).
3. Code checks hard facts, then the AI proof-verifier checks the checklist (GitHub: on the merge commit).
4. Small + hard-proof + listed worker: the payout agent signs a payout request.
5. The Bloxchain account pays the listed worker, reverts for an unknown payee, or holds big payouts for the organiser.
