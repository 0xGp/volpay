# Volpay

> Contributor **market board** for event volunteers, DAO contributors, and security / bug-bounty work: **list → tag-match claim → assign ENSv2 → signed proof → payout request** through a ParticleCS (**Bloxchain**) governed account. The agent may only **request**; it never holds the treasury.

<p align="center">
  <img src="public/landing/shots/task-board.png" alt="Volpay organiser market / task board" width="920" />
</p>

<p align="center"><em>Organiser market board — the product surface judges should open first.</em></p>

**Repo:** [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay)  
**Live demo:** [https://volpay-one.vercel.app](https://volpay-one.vercel.app)  
**Partner prizes:** **ENS** + **ParticleCS (Bloxchain)** only. Uniswap is out of this submission ([ADR 009](docs/decisions/009-uniswap-treasury-fund.md) superseded).

**Slides:** [Canva deck](https://canva.link/1v405oi885wjlv3)

## How the GitHub branches are arranged

Work never lands on `main` first. A short branch is cut from `dev`, opened as a pull request into `dev`, and merged there. `dev` is what this repo shows. `main` is production and only receives `dev` when there is a release.

```mermaid
flowchart LR
  ui["ui/* interface"] --> dev["dev"]
  feat["feat/* product"] --> dev
  fix["fix/*"] --> dev
  docs["docs/* chore/* test/*"] --> dev
  dev --> main["main"]
```

| Branch | Role | On GitHub |
|---|---|---|
| `dev` | Integration. Pull requests land here. This is the branch GitHub opens. | [dev](https://github.com/0xGp/volpay/tree/dev) |
| `main` | Production. Updated from `dev` only for a release. | [main](https://github.com/0xGp/volpay/tree/main) |

Work branches still on the remote, grouped by prefix. Full list: [branches](https://github.com/0xGp/volpay/branches).

| Prefix | Branches |
|---|---|
| `docs/` | [author-0xgp](https://github.com/0xGp/volpay/tree/docs/author-0xgp) · [drop-uniswap-ai-agents](https://github.com/0xGp/volpay/tree/docs/drop-uniswap-ai-agents) · [readme-judge-ship](https://github.com/0xGp/volpay/tree/docs/readme-judge-ship) |
| `feat/` | [bloxchain-drop-uniswap](https://github.com/0xGp/volpay/tree/feat/bloxchain-drop-uniswap) · [bloxchain-focus](https://github.com/0xGp/volpay/tree/feat/bloxchain-focus) · [ens-subname-addr](https://github.com/0xGp/volpay/tree/feat/ens-subname-addr) · [github-hard-facts](https://github.com/0xGp/volpay/tree/feat/github-hard-facts) |
| `ui/` | [agent-on-hide-claim-tags](https://github.com/0xGp/volpay/tree/ui/agent-on-hide-claim-tags) · [connect-identity-modal](https://github.com/0xGp/volpay/tree/ui/connect-identity-modal) · [connect-sepolia-sync](https://github.com/0xGp/volpay/tree/ui/connect-sepolia-sync) · [create-task-import-assign](https://github.com/0xGp/volpay/tree/ui/create-task-import-assign) · [ens-already-onchain](https://github.com/0xGp/volpay/tree/ui/ens-already-onchain) · [ens-assign-onchain](https://github.com/0xGp/volpay/tree/ui/ens-assign-onchain) · [hide-claim-when-agent-on](https://github.com/0xGp/volpay/tree/ui/hide-claim-when-agent-on) · [human-pr-pipeline](https://github.com/0xGp/volpay/tree/ui/human-pr-pipeline) · [light-only](https://github.com/0xGp/volpay/tree/ui/light-only) · [mock-assign-notify](https://github.com/0xGp/volpay/tree/ui/mock-assign-notify) · [organiser-linked-ens](https://github.com/0xGp/volpay/tree/ui/organiser-linked-ens) · [organiser-wallet-ens-link](https://github.com/0xGp/volpay/tree/ui/organiser-wallet-ens-link) · [save-board-skeleton](https://github.com/0xGp/volpay/tree/ui/save-board-skeleton) · [wallet-payout-button](https://github.com/0xGp/volpay/tree/ui/wallet-payout-button) · [worker-live-wallet](https://github.com/0xGp/volpay/tree/ui/worker-live-wallet) · [worker-profile-address](https://github.com/0xGp/volpay/tree/ui/worker-profile-address) · [worker-show-market-listings](https://github.com/0xGp/volpay/tree/ui/worker-show-market-listings) · [worker-submit-page](https://github.com/0xGp/volpay/tree/ui/worker-submit-page) · [worker-wallet-link](https://github.com/0xGp/volpay/tree/ui/worker-wallet-link) · [worker-wallet-persist](https://github.com/0xGp/volpay/tree/ui/worker-wallet-persist) |

---

## Judges: where to look

| Start here | Why |
|---|---|
| **Live app → `/` then Open app → organiser** | Landing + market board ([task board shot](public/landing/shots/task-board.png) above) |
| [docs/operations/judging-stand.md](docs/operations/judging-stand.md) | Five-category judging stand (technicality, originality, …) |
| [docs/operations/submission-info.md](docs/operations/submission-info.md) | Project blurb + **required AI attribution** for the dashboard |
| [docs/SCOPE.md](docs/SCOPE.md) | In / out of scope, definition of done, demo acceptance |
| [docs/architecture.md](docs/architecture.md) | How the parts fit (Poteto-style architecture brief) |
| [docs/diagrams/](docs/diagrams/README.md) | Pictures: system flow, payout sequence, agents, ERD |
| [test/features/](test/features/README.md) | Spec `.md` files — acceptance cases used to validate AI output |
| Partner sections below | ENS + ParticleCS docs, ADRs, diagrams |

**Core money path (say this out loud):** signed receipt → **hard facts** (code) → ENS payee → **Bloxchain governance** (ParticleCS Guard). The payout agent **requests** only. AI checklist is **not** a money gate ([proofs](docs/features/proofs.md), [payouts](docs/features/payouts.md)).

---

## How AI was used to build this (attribution)

ETHGlobal allows Cursor / Claude / Copilot-class tools when the submission says where they were used and **humans still directed** the work. Specs, prompts, and plans ship in-repo.

### Scaffolding — Poteto / Lauren architecture

I started from a brief **architecture folder** in the style associated with **Lauren (Poteto)**: scope lock, ADRs, feature docs, agent roles, verification, and a supervisor gate — not “vibe code then document.”

1. I gave the AI that architecture brief and asked it to act as a **senior engineer**: propose folder hierarchy, ADRs, agent ROLE/TASKS/VERIFICATION, and the money-path rules.
2. I **validated** every major call: ENS as payee, Bloxchain roles (agent = `AGENT_REQUESTER` only), signed receipt ≠ URL, market list → claim → assign ([docs/decisions/](docs/decisions/README.md), [AGENTS.md](AGENTS.md), [agents/](agents/README.md)).
3. Implementation followed **spec → code → selftest / `*.spec.md`**, not the reverse. Specs live under [test/features/](test/features/README.md); feature behaviour under [docs/features/](docs/features/README.md).

### Coding

AI was **heavily used** for implementation (App Router desks, Drizzle, GitHub hard facts, PR watch, auto-sign receipt, payout rail, landing). I directed:

- money rules and refusals (`lib/payouts/decide.ts`, Bloxchain submit)
- domain boundaries (`lib/`, `app/api/`)
- “no invented tx hashes,” graceful degradation, ship-through-`dev`

### UI / UX for developers

I studied desk / developer-tool UX (dense but calm boards, masonry pins, clear ENS pay lines, few words on money screens) and **directed** the AI toward that language: organiser + worker desks, logo-only mark, soft motion, proof review without fake dashboards. Brand: [docs/brand/brand-identity.md](docs/brand/brand-identity.md). Screens: [docs/ui/screens/README.md](docs/ui/screens/README.md).

### Documentation & research

AI drafted and expanded docs; I validated against SCOPE and partner prize pages. Research folders stay as evidence: [docs/research/](docs/research/README.md) (ENS, GitHub proof, Particle/Bloxchain, OpenAI checklist research). Workflow: [docs/workflow/](docs/workflow/README.md).

### Specs as validation

`test/features/*.spec.md` are the contract. If the UI or agent drifts, the spec is the check judges can open without running the whole stack (examples: [market-board](test/features/market-board.spec.md), [payouts](test/features/payouts.spec.md), [worker PR pipeline](test/features/worker-human-pr-pipeline.spec.md)).

Dashboard paste text: [docs/operations/submission-info.md](docs/operations/submission-info.md).

---

## Partner tools — where they show up

### ENS

| Read | What you’ll see |
|---|---|
| [docs/features/ens-identity.md](docs/features/ens-identity.md) | Org ENSv2 payees, resolve before pay |
| [ADR 002](docs/decisions/002-ensv2-sepolia.md) | ENSv2 on Sepolia |
| [ADR 008](docs/decisions/008-github-security-bounty-proof.md) | Signed receipt binds worker ENS |
| Live UI | `/organiser/ens`, assign map, `pay → {github}.volpay.eth` |
| Shot | [ENS lookup](public/landing/shots/ens-lookup.png) |

### ParticleCS / Bloxchain

| Read | What you’ll see |
|---|---|
| [blockchain/particlecs-bloxchain/README.md](blockchain/particlecs-bloxchain/README.md) | BasicAccount, roles, Sepolia |
| [lib/bloxchain/README.md](lib/bloxchain/README.md) | Configure + submit (relay Broadcaster) |
| [ADR 003](docs/decisions/003-bloxchain-governed-account.md) | Governed treasury |
| [ADR 005](docs/decisions/005-relay-broadcaster.md) | Relay holds Broadcaster only |
| [docs/features/payouts.md](docs/features/payouts.md) | Request → Guard → allow / revert |
| Shot | [Bloxchain wallet](public/landing/shots/bloxchain-wallet.png) |

### Diagrams

Sources and pictures: [docs/diagrams/](docs/diagrams/README.md). Narrative: [docs/architecture.md](docs/architecture.md).

**System flow** — organiser → worker → verify → pay. [Mermaid](docs/diagrams/system-flow.md)

![System flow](docs/diagrams/png/system-flow.png)

**Payout sequence** — agent request → relay → Bloxchain. [Mermaid](docs/diagrams/payout-sequence.md)

![Payout sequence](docs/diagrams/png/payout-sequence.png)

**Agent supervision** — supervisor versus the runtime agents. [Mermaid](docs/diagrams/agent-supervision.md)

![Agent supervision](docs/diagrams/png/agent-supervision.png)

**Data model** — Postgres entities. [Mermaid](docs/diagrams/data-model-erd.md)

![Data model](docs/diagrams/png/data-model-erd.png)

**Folder hierarchy** — repo layout. [Mermaid](docs/diagrams/folder-hierarchy.md)

![Folder hierarchy](docs/diagrams/png/folder-hierarchy.png)

---

## Core loop (product)

1. Organiser connects GitHub, **lists** a bounty (tags ≤ 3, checklist, bounty, repo/issue).
2. Worker sets skill tags → **Take over** (rules match) or claim → organiser **assigns** exclusive GitHub↔ENSv2.
3. Dev agent **watches GitHub**; on merge it **auto-signs** a structured receipt (URL alone is never proof).
4. **Hard facts** check merge, SHA, bindings, ENS. Then **Bloxchain governance** (ParticleCS Guard) — payout agent requests only.
5. Listed worker can be paid; unlisted / raw `0x` is blocked or reverted on-chain.

Deep-dive: [market-board](docs/features/market-board.md) · [ADR 010](docs/decisions/010-marketplace-matching.md) · [ai-agents](docs/features/ai-agents.md).

**Stack:** Next.js App Router, Drizzle + Postgres, Vercel — [ADR 001](docs/decisions/001-stack.md).

---

## Docs map

Index: [docs/README.md](docs/README.md).

| Path | Start here |
|---|---|
| [docs/SCOPE.md](docs/SCOPE.md) | Scope lock + demo acceptance |
| [docs/NEEDS.md](docs/NEEDS.md) | Owner env / keys (no secrets) |
| [docs/features/](docs/features/README.md) | Market, proofs, payouts, ENS, agents, … |
| [docs/decisions/](docs/decisions/README.md) | ADRs 000–010 |
| [docs/operations/](docs/operations/README.md) | Local, Sepolia demo, submission, judging |
| [docs/research/](docs/research/README.md) | Prize + partner research |
| [docs/reference/file-tracking.md](docs/reference/file-tracking.md) | File inventory |
| [AGENTS.md](AGENTS.md) | Agent entry + ship-through-`dev` |

## Repo folders

| Folder | Pointer |
|---|---|
| [app/](app/README.md) | `/organiser`, `/worker`, `/board`, APIs |
| [lib/](lib/README.md) | Domain code (tasks, claims, proofs, github, payouts, bloxchain, ens) |
| [db/](db/README.md) | Drizzle schema |
| [blockchain/](blockchain/README.md) | ENS + Bloxchain |
| [agents/](agents/README.md) | Role / tasks / verification |
| [test/](test/README.md) | Feature + migration specs |
| [FEEDBACK.md](FEEDBACK.md) | ParticleCS prize feedback |

## Root

| File | What |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules for coding agents |
| [compose.yaml](compose.yaml) | Local Postgres |
| [.env.example](.env.example) | Env names only — never real secrets |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branch / PR standards |
