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

## Product decisions already made

- Product: **Volpay**, a Contributor Payout Agent for event volunteers, DAO contributors, and **developer security / bug-bounty** tasks (see [docs/decisions/000-product-name.md](docs/decisions/000-product-name.md)). **Accepted.**
- Identity: ENSv2 on **Sepolia** ([ADR 002](docs/decisions/002-ensv2-sepolia.md)).
- Treasury: **Bloxchain (ParticleCS) governed account** on Sepolia ([ADR 003](docs/decisions/003-bloxchain-governed-account.md)).
- Proof: three layers: hard fact checks, AI checklist verdict, on-chain money rules ([ADR 004](docs/decisions/004-ai-verification-layers.md)). MVP proof types: signed check-in **and** GitHub security PR ([ADR 008](docs/decisions/008-github-security-bounty-proof.md)). **Accepted.**
- Relay holds the Broadcaster key only ([ADR 005](docs/decisions/005-relay-broadcaster.md)).
- Stack: **one Next.js (App Router) full-stack app**, API route handlers and server actions, PostgreSQL with **Drizzle**, deploy on **Vercel** ([ADR 001](docs/decisions/001-stack.md)). **Accepted.**
- Target prizes: ENS ($5K) and ParticleCS ($1.75K).

## Working agreement

- One task at a time, from your TASKS.md.
- Before starting: restate the task, the end goal it serves, and how it will be verified.
- After finishing: run the tests, update docs, report with evidence.
- When blocked: follow [docs/workflow/when-blocked.md](docs/workflow/when-blocked.md).
- The [supervisor agent](agents/supervisor-agent/ROLE.md) reviews every task against scope and verification.

## Learned User Preferences

- (continual-learning writes here: plain bullets, max 12)

## Learned Workspace Facts

- MVP proof types: `signed_check_in` (volunteers) and `github_security_pr` (developer security/bug bounty); assigned worker ENS only (not open marketplace). ADR 008 Accepted.
