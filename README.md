# Volpay

> A contributor **market board** for event volunteers, DAO contributors, and security/bug-bounty work: list → tag-match claim → assign ENSv2 → verify proof → payout **request** through a ParticleCS (Bloxchain) governed account that can only pay listed workers.

**Repo:** [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay)  
**Partner prizes:** ENS + ParticleCS. Uniswap is not in this submission ([ADR 009](docs/decisions/009-uniswap-treasury-fund.md) superseded).

**Status:** live Postgres market board (free-typed tags, max 3; worker **Take over** on tag overlap), signed receipts, GitHub hard facts / PR watch, and a payout **request** are in the app. Matching is **rules-based** (no LLM). The checklist is not a live model call yet. On-chain allow and block still need the Bloxchain account. ETHGlobal Agentic Markets, due **Sun 6 Dec 2026, 18:00 WAT**.

**Stack (accepted):** one Next.js (App Router) full-stack app — route groups, API route handlers and server actions — PostgreSQL with Drizzle, deploy on Vercel. See [docs/decisions/001-stack.md](docs/decisions/001-stack.md).

## Start here

| If you are… | Read |
|---|---|
| An AI coding agent | [AGENTS.md](AGENTS.md) → [docs/SCOPE.md](docs/SCOPE.md) → [docs/architecture.md](docs/architecture.md) |
| Godspower (owner) | [docs/NEEDS.md](docs/NEEDS.md) (what you must set up), then [docs/SCOPE.md](docs/SCOPE.md) |
| Judge / partner | [docs/operations/submission-info.md](docs/operations/submission-info.md), [docs/operations/judging-stand.md](docs/operations/judging-stand.md) |
| Contributing / PRs | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Looking for pictures | [docs/diagrams/](docs/diagrams/README.md) (Mermaid + PNG) |
| Looking for research | [docs/research/](docs/research/README.md) |

## Core loop (short)

1. Organiser connects GitHub, **lists** a bounty on the market board (checklist, bounty, repo/issue, up to **3 typed tags**). Assignee optional at create.
2. Worker sets skill tags → **Take over** (agent claims tag overlaps) or manual claim → organiser **Assign** → exclusive GitHub↔ENSv2 payee.
3. After assign, worker agent **watches GitHub** for the human’s PR (or human enters PR #). Worker submits proof: signed check-in **or** a **signed structured GitHub proof receipt** — a PR URL alone is not proof.
4. Code checks hard facts, then the AI proof-verifier checks the checklist (GitHub: on the merge commit).
5. Small + hard-proof + listed worker: the payout agent signs a payout request.
6. The Bloxchain account pays the listed worker, reverts for an unknown payee, or holds big payouts for the organiser.

Feature deep-dive: [docs/features/market-board.md](docs/features/market-board.md) · [ADR 010](docs/decisions/010-marketplace-matching.md).

## Diagrams (point here)

Mermaid sources + PNG renders live under [docs/diagrams/](docs/diagrams/README.md):

| Diagram | What it shows | Links |
|---|---|---|
| System flow | Organiser → worker → verify → pay | [md](docs/diagrams/system-flow.md) · [png](docs/diagrams/png/system-flow.png) |
| Payout sequence | Agent request → relay → Bloxchain | [md](docs/diagrams/payout-sequence.md) · [png](docs/diagrams/png/payout-sequence.png) |
| Agent supervision | Supervisor vs runtime agents | [md](docs/diagrams/agent-supervision.md) · [png](docs/diagrams/png/agent-supervision.png) |
| Data model ERD | Postgres entities | [md](docs/diagrams/data-model-erd.md) · [png](docs/diagrams/png/data-model-erd.png) |
| Folder hierarchy | Repo layout | [md](docs/diagrams/folder-hierarchy.md) · [png](docs/diagrams/png/folder-hierarchy.png) |

Narrative architecture (text): [docs/architecture.md](docs/architecture.md).

## Docs map (`docs/`)

Index: [docs/README.md](docs/README.md). Every subfolder has its own README.

| Path | What’s inside | Start here |
|---|---|---|
| [docs/SCOPE.md](docs/SCOPE.md) | End goal, in/out of scope, definition of done, demo acceptance, cut list, risks | Scope lock |
| [docs/NEEDS.md](docs/NEEDS.md) | What the owner must provide (no secrets) | Env / keys checklist |
| [docs/architecture.md](docs/architecture.md) | On-chain vs off-chain parts and data flow | How pieces fit |
| [docs/diagrams/](docs/diagrams/README.md) | Mermaid + PNG: system, payout, agents, ERD, folders | Pictures above |
| [docs/features/](docs/features/README.md) | One doc per feature: [market-board](docs/features/market-board.md), [tasks](docs/features/tasks.md), [proofs](docs/features/proofs.md), [verification](docs/features/verification.md), [payouts](docs/features/payouts.md), [ens-identity](docs/features/ens-identity.md), [ai-agents](docs/features/ai-agents.md), [worker PR pipeline](docs/features/worker-human-pr-pipeline.md), [audit-log](docs/features/audit-log.md), [swaps](docs/features/swaps.md) (superseded) | Product behaviour |
| [docs/decisions/](docs/decisions/README.md) | ADRs 000–010 (stack, ENS, Bloxchain, proof layers, market matching, …) | Locked decisions |
| [docs/operations/](docs/operations/README.md) | Local setup, Sepolia demo, [submission-info](docs/operations/submission-info.md), [judging-stand](docs/operations/judging-stand.md), checklist | Run / submit / judge |
| [docs/phases/](docs/phases/README.md) | Build phases (e.g. GitHub→ENS assign, deadline order) | What ships next |
| [docs/workflow/](docs/workflow/README.md) | Reframe → plan → build → verify → PR review → continual learning | How agents work |
| [docs/ui/](docs/ui/README.md) | Screens, flows, design tokens, design system, inspora refs | Interface design |
| [docs/brand/](docs/brand/brand-identity.md) | Brand identity (desk look, logo mark) | Visual language |
| [docs/research/](docs/research/README.md) | Problem research, competitors, prize requirements, OpenAI / GitHub / ENS notes | Background |
| [docs/prompts/](docs/prompts/README.md) | Agent prompts (proof-verifier, supervisor, no-hallucination) | Prompt text |
| [docs/questions/](docs/questions/README.md) | Open + hard questions; parking lot | Unresolved / parked |
| [docs/reference/](docs/reference/README.md) | [module-map](docs/reference/module-map.md), [file-tracking](docs/reference/file-tracking.md), [glossary](docs/reference/glossary.md) | Index of files & terms |

## Repo folder map

| Folder | What’s inside | Docs pointer |
|---|---|---|
| [app/](app/README.md) | Next.js App Router: `/organiser`, `/worker`, `/board`, `app/api` | [docs/ui/screens](docs/ui/screens/README.md) |
| [lib/](lib/README.md) | Domain: [tasks](lib/tasks/README.md), [claims](lib/claims/README.md), [market](lib/market/README.md), proofs, github, payouts, workers, ens, bloxchain, … | [docs/features/](docs/features/README.md) |
| [db/](db/README.md) | Drizzle schema + migrations | [docs/decisions/006-database.md](docs/decisions/006-database.md), ERD [diagram](docs/diagrams/data-model-erd.md) |
| [blockchain/](blockchain/README.md) | ENSv2 + Bloxchain setup / scripts | [docs/features/ens-identity.md](docs/features/ens-identity.md), [ADR 003](docs/decisions/003-bloxchain-governed-account.md) |
| [agents/](agents/README.md) | Supervisor, organiser, proof-verifier, payout agent roles | [docs/features/ai-agents.md](docs/features/ai-agents.md), [agent-supervision](docs/diagrams/agent-supervision.md) |
| [test/](test/README.md) | Feature + migration specs | e.g. [test/features/market-board.spec.md](test/features/market-board.spec.md) |
| [deploy/](deploy/README.md) | Vercel / live demo notes | [docs/operations/](docs/operations/README.md) |
| [scripts/](scripts/README.md) | Local / production helpers | [docs/operations/local-setup.md](docs/operations/local-setup.md) |
| [docs/](docs/README.md) | All documentation (table above) | This section |

## Root files

| File | What it is |
|---|---|
| [AGENTS.md](AGENTS.md) | Agent entry point: rules, decisions, ship-through-`dev` |
| [compose.yaml](compose.yaml) | Local PostgreSQL |
| [.env.example](.env.example) | Placeholder variable names only — no secrets |
| [FEEDBACK.md](FEEDBACK.md) | ParticleCS prize feedback file |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branch, commit, and PR standards |
