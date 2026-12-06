# AGENTS.md: agent entry point for Volpay

Read this before any work. Then read [docs/SCOPE.md](docs/SCOPE.md).

## Read first (in order)

1. [docs/SCOPE.md](docs/SCOPE.md): end goal, in scope, out of scope, definition of done, demo acceptance.
2. [docs/architecture.md](docs/architecture.md): how the parts fit.
3. [docs/decisions/](docs/decisions/README.md): decisions already made (ADRs).
4. [docs/workflow/](docs/workflow/README.md): reframe → plan → build → verify → PR review → continual learning.
5. Your own agent folder in [agents/](agents/README.md): ROLE.md, TASKS.md, VERIFICATION.md, tests/.

## Non-negotiable rules

1. **Scope lock.** Build only what [docs/SCOPE.md](docs/SCOPE.md) lists as in scope. Anything else goes to [docs/questions/open-questions.md](docs/questions/open-questions.md) as a suggestion, not into code.
2. **Ask the owner before a major change.** Major = new dependency, new chain, new service, schema change, change to payout rules, or anything that moves money rules.
3. **Simplest safe solution.** Prefer the smallest change that meets the definition of done.
4. **Never log secrets.** No private keys, API keys, seed phrases or `.env` contents in logs, docs, commits or screenshots.
5. **Every change updates docs and adds tests.** A change without a doc update and a test (or test spec) is not done.
6. **No claims without evidence.** Say VERIFIED only with an artifact: test output, explorer link, tx hash. Otherwise say NOT VERIFIED or INCONCLUSIVE. Inconclusive is not a pass.
7. **Documentation standards.** Keep [docs/reference/file-tracking.md](docs/reference/file-tracking.md) current when files are added or moved. Every function gets a doc comment (what it does, inputs, outputs, errors).
8. **Error handling and fault isolation.** One failing part must not break the whole app (graceful degradation). Errors are caught at domain boundaries in `lib/` and logged without secrets.
9. **Money rules live on-chain.** The payout agent can only request payouts. It never holds Owner, Broadcaster or Recovery roles on the Bloxchain account.
10. **Ship through `dev`.** Every change updates the docs in the same commit. Commit on a work branch, never on `main`. Interface work uses `ui/<short-slug>`. Other work uses `feat/`, `fix/`, `docs/`, `chore/`, or `test/`. Push that branch, then merge it into `dev` when the task is done. `dev` is the integration branch before production. Do not merge to `main` unless the owner asks to release.

## Product decisions already made

- Product: **Volpay**, a Contributor Payout Agent for event volunteers, DAO contributors, and **developer security / bug-bounty** tasks (see [docs/decisions/000-product-name.md](docs/decisions/000-product-name.md)). **Accepted.**
- Identity: ENSv2 on **Sepolia** ([ADR 002](docs/decisions/002-ensv2-sepolia.md)).
- Treasury: **Bloxchain (ParticleCS) governed account** on Sepolia ([ADR 003](docs/decisions/003-bloxchain-governed-account.md)).
- Proof: three layers: hard fact checks, AI checklist verdict, on-chain money rules ([ADR 004](docs/decisions/004-ai-verification-layers.md)). MVP proof types: signed check-in **and** GitHub security PR via **signed structured receipt** (not URL paste) ([ADR 008](docs/decisions/008-github-security-bounty-proof.md)). **Accepted.**
- Relay holds the Broadcaster key only ([ADR 005](docs/decisions/005-relay-broadcaster.md)).
- Stack: **one Next.js (App Router) full-stack app**, API route handlers and server actions, PostgreSQL with **Drizzle**, deploy on **Vercel** ([ADR 001](docs/decisions/001-stack.md)). **Accepted.**
- Target prizes: **ENS** + **ParticleCS** (Bloxchain). Uniswap fund rail **dropped** from demo ([ADR 009](docs/decisions/009-uniswap-treasury-fund.md) superseded). Theme = **AI agents**: market match (rules tags) + proof-verifier + payout agent ([ADR 010](docs/decisions/010-marketplace-matching.md)).

## Working agreement

- One task at a time, from your TASKS.md.
- Before starting: restate the task, the end goal it serves, and how it will be verified.
- After finishing: run the tests, update docs, push the work branch, merge it into `dev`, report with evidence.
- When blocked: follow [docs/workflow/when-blocked.md](docs/workflow/when-blocked.md).
- The [supervisor agent](agents/supervisor-agent/ROLE.md) reviews every task against scope and verification.

## Learned User Preferences

- Ship path for every chat in this folder: update the docs in the same change, push a work branch (`ui/…` for interface), merge into `dev` before any production release on `main`.

## Learned Workspace Facts

- MVP proof types: `signed_check_in` (thin volunteer path) and `github_security_pr` (core: org bounties + ENS); proof = **signed structured receipt** — URL alone is not proof. ADR 008 Accepted. Market: list → typed tags (max 3) → Take over / claim → assign ENS before pay ([ADR 010](docs/decisions/010-marketplace-matching.md)); not open pay-anyone.
- Partner prizes: ENS + ParticleCS only; Uniswap not required for ship. Agents: rules tag match + proof-verifier (checklist) + payout agent (request only); never bypass Bloxchain allowlist.
- UI: `/organiser` market + claim inbox, `/worker` Take over + tags, `/board`; logo-only block-node mark; top-right bell+avatar; Lucide role switch; soft GSAP; GitHub profile + ENSv2 payee. Brand: `docs/brand/brand-identity.md`.
- Phase 02 assign map still used **at assign time** — `docs/phases/02-functionality-github-ens-assign.md`. Market matching: `docs/features/market-board.md`.
