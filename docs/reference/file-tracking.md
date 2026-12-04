# File tracking

Every file in the repo and what it is for. Update when files are added or moved.

| File | Purpose |
|---|---|
| [file-tracking.md](file-tracking.md) | List of files and purpose (this file) |
| [`.gitignore`](../../.gitignore) | Ignore `.env`, `node_modules`, `.next` |
| [`.env.example`](../../.env.example) | Placeholder env var names only. Never commit real values. |
| [`AGENTS.md`](../../AGENTS.md) | Agent entry point for Volpay |
| [`agents/organiser-agent/ROLE.md`](../../agents/organiser-agent/ROLE.md) | Organiser agent: ROLE |
| [`agents/organiser-agent/TASKS.md`](../../agents/organiser-agent/TASKS.md) | Organiser agent: TASKS |
| [`agents/organiser-agent/tests/organiser.spec.md`](../../agents/organiser-agent/tests/organiser.spec.md) | Test spec: organiser agent |
| [`agents/organiser-agent/tests/README.md`](../../agents/organiser-agent/tests/README.md) | organiser-agent/tests |
| [`agents/organiser-agent/VERIFICATION.md`](../../agents/organiser-agent/VERIFICATION.md) | Organiser agent: VERIFICATION |
| [`agents/payout-agent/ROLE.md`](../../agents/payout-agent/ROLE.md) | Payout agent: ROLE |
| [`agents/payout-agent/TASKS.md`](../../agents/payout-agent/TASKS.md) | Payout agent: TASKS |
| [`agents/payout-agent/tests/payout-sepolia.spec.md`](../../agents/payout-agent/tests/payout-sepolia.spec.md) | Test spec: Sepolia live demo |
| [`agents/payout-agent/tests/payout.spec.md`](../../agents/payout-agent/tests/payout.spec.md) | Test spec: payout agent |
| [`agents/payout-agent/tests/README.md`](../../agents/payout-agent/tests/README.md) | payout-agent/tests |
| [`agents/payout-agent/VERIFICATION.md`](../../agents/payout-agent/VERIFICATION.md) | Payout agent: VERIFICATION |
| [`agents/proof-verifier-agent/ROLE.md`](../../agents/proof-verifier-agent/ROLE.md) | Proof-verifier agent: ROLE |
| [`agents/proof-verifier-agent/TASKS.md`](../../agents/proof-verifier-agent/TASKS.md) | Proof-verifier agent: TASKS |
| [`agents/proof-verifier-agent/tests/proof-verifier.spec.md`](../../agents/proof-verifier-agent/tests/proof-verifier.spec.md) | Test spec: proof verifier |
| [`agents/proof-verifier-agent/tests/README.md`](../../agents/proof-verifier-agent/tests/README.md) | proof-verifier-agent/tests |
| [`agents/proof-verifier-agent/VERIFICATION.md`](../../agents/proof-verifier-agent/VERIFICATION.md) | Proof-verifier agent: VERIFICATION |
| [`agents/README.md`](../../agents/README.md) | agents/ |
| [`agents/supervisor-agent/ROLE.md`](../../agents/supervisor-agent/ROLE.md) | Supervisor agent: ROLE |
| [`agents/supervisor-agent/TASKS.md`](../../agents/supervisor-agent/TASKS.md) | Supervisor agent: TASKS |
| [`agents/supervisor-agent/tests/README.md`](../../agents/supervisor-agent/tests/README.md) | supervisor-agent/tests |
| [`agents/supervisor-agent/tests/supervisor.spec.md`](../../agents/supervisor-agent/tests/supervisor.spec.md) | Test spec: supervisor gates |
| [`agents/supervisor-agent/VERIFICATION.md`](../../agents/supervisor-agent/VERIFICATION.md) | Supervisor agent: VERIFICATION |
| [`app/(organiser)/README.md`](<../../app/(organiser)/README.md>) | app/(organiser) |
| [`app/(worker)/README.md`](<../../app/(worker)/README.md>) | app/(worker) |
| [`app/api/README.md`](../../app/api/README.md) | app/api |
| [`app/README.md`](../../app/README.md) | Single Next.js App Router app |
| [`blockchain/contracts/README.md`](../../blockchain/contracts/README.md) | blockchain/contracts |
| [`blockchain/deployments/README.md`](../../blockchain/deployments/README.md) | blockchain/deployments |
| [`blockchain/ens/README.md`](../../blockchain/ens/README.md) | blockchain/ens |
| [`blockchain/particlecs-bloxchain/README.md`](../../blockchain/particlecs-bloxchain/README.md) | blockchain/particlecs-bloxchain |
| [`blockchain/README.md`](../../blockchain/README.md) | blockchain/ |
| [`compose.yaml`](../../compose.yaml) | Local PostgreSQL 16 only |
| [`db/migrations/README.md`](../../db/migrations/README.md) | db/migrations |
| [`db/README.md`](../../db/README.md) | PostgreSQL / Drizzle schema and migrations |
| [`db/schema.md`](../../db/schema.md) | Database schema (draft, PostgreSQL) |
| [`deploy/README.md`](../../deploy/README.md) | Vercel deploy notes |
| [`docs/architecture.md`](../../docs/architecture.md) | System architecture: Next.js app, lib domains, chain |
| [`docs/decisions/000-product-name.md`](../../docs/decisions/000-product-name.md) | ADR 000: product name Volpay (Accepted) |
| [`docs/decisions/001-stack.md`](../../docs/decisions/001-stack.md) | ADR 001: Next.js App Router + Drizzle + Vercel (Accepted) |
| [`docs/decisions/002-ensv2-sepolia.md`](../../docs/decisions/002-ensv2-sepolia.md) | ADR 002: ENSv2 on Sepolia for identity |
| [`docs/decisions/003-bloxchain-governed-account.md`](../../docs/decisions/003-bloxchain-governed-account.md) | ADR 003: Bloxchain (ParticleCS) governed account as treasury |
| [`docs/decisions/004-ai-verification-layers.md`](../../docs/decisions/004-ai-verification-layers.md) | ADR 004: AI verification in three layers |
| [`docs/decisions/005-relay-broadcaster.md`](../../docs/decisions/005-relay-broadcaster.md) | ADR 005: Relay holds the Broadcaster key only |
| [`docs/decisions/006-database.md`](../../docs/decisions/006-database.md) | ADR 006: Database |
| [`docs/decisions/007-scope-lock.md`](../../docs/decisions/007-scope-lock.md) | ADR 007: Scope lock and supervisor gate |
| [`docs/decisions/008-github-security-bounty-proof.md`](../../docs/decisions/008-github-security-bounty-proof.md) | ADR 008: GitHub security / bug-bounty PR proof in MVP (Accepted) |
| [`docs/decisions/README.md`](../../docs/decisions/README.md) | decisions/ (ADRs) |
| [`docs/diagrams/agent-supervision.md`](../../docs/diagrams/agent-supervision.md) | Agent supervision |
| [`docs/diagrams/data-model-erd.md`](../../docs/diagrams/data-model-erd.md) | Data model ERD (draft) |
| [`docs/diagrams/folder-hierarchy.md`](../../docs/diagrams/folder-hierarchy.md) | Folder hierarchy |
| [`docs/diagrams/payout-sequence.md`](../../docs/diagrams/payout-sequence.md) | Payout sequence |
| [`docs/diagrams/png/agent-supervision.png`](../../docs/diagrams/png/agent-supervision.png) | Rendered diagram PNG |
| [`docs/diagrams/png/data-model-erd.png`](../../docs/diagrams/png/data-model-erd.png) | Rendered diagram PNG |
| [`docs/diagrams/png/folder-hierarchy.png`](../../docs/diagrams/png/folder-hierarchy.png) | Rendered diagram PNG |
| [`docs/diagrams/png/payout-sequence.png`](../../docs/diagrams/png/payout-sequence.png) | Rendered diagram PNG |
| [`docs/diagrams/png/system-flow.png`](../../docs/diagrams/png/system-flow.png) | Rendered diagram PNG |
| [`docs/diagrams/README.md`](../../docs/diagrams/README.md) | diagrams/ |
| [`docs/diagrams/system-flow.md`](../../docs/diagrams/system-flow.md) | System flow |
| [`docs/features/audit-log.md`](../../docs/features/audit-log.md) | Feature: audit-log |
| [`docs/features/ens-identity.md`](../../docs/features/ens-identity.md) | Feature: ens-identity |
| [`docs/features/payouts.md`](../../docs/features/payouts.md) | Feature: payouts |
| [`docs/features/proofs.md`](../../docs/features/proofs.md) | Feature: proofs |
| [`docs/features/README.md`](../../docs/features/README.md) | features/ |
| [`docs/features/tasks.md`](../../docs/features/tasks.md) | Feature: tasks |
| [`docs/features/verification.md`](../../docs/features/verification.md) | Feature: verification |
| [`docs/NEEDS.md`](../../docs/NEEDS.md) | What the owner must provide or set up (no secrets) |
| [`docs/operations/git-and-pr-standards.md`](../../docs/operations/git-and-pr-standards.md) | Conventional Commits, PR rules, branch protection |
| [`docs/operations/local-setup.md`](../../docs/operations/local-setup.md) | Local setup (placeholder) |
| [`docs/operations/README.md`](../../docs/operations/README.md) | operations/ |
| [`docs/operations/sepolia-demo.md`](../../docs/operations/sepolia-demo.md) | Sepolia demo runbook (draft) |
| [`docs/operations/submission-checklist.md`](../../docs/operations/submission-checklist.md) | Submission checklist |
| [`docs/prompts/no-hallucination-and-formal-verification.md`](../../docs/prompts/no-hallucination-and-formal-verification.md) | No-hallucination and formal-verification prompt |
| [`docs/prompts/proof-verifier-prompt.md`](../../docs/prompts/proof-verifier-prompt.md) | Proof-verifier prompt (draft) |
| [`docs/prompts/README.md`](../../docs/prompts/README.md) | prompts/ |
| [`docs/prompts/supervisor-review-prompt.md`](../../docs/prompts/supervisor-review-prompt.md) | Supervisor review prompt (draft) |
| [`docs/questions/hard-questions.md`](../../docs/questions/hard-questions.md) | Hard questions |
| [`docs/questions/open-questions.md`](../../docs/questions/open-questions.md) | Open questions |
| [`docs/questions/README.md`](../../docs/questions/README.md) | questions/ |
| [`docs/README.md`](../../docs/README.md) | docs/ |
| [`docs/reference/glossary.md`](../../docs/reference/glossary.md) | Glossary |
| [`docs/reference/module-map.md`](../../docs/reference/module-map.md) | Map of lib domains to app routes, chain, and agents |
| [`docs/reference/README.md`](../../docs/reference/README.md) | reference/ |
| [`docs/research/01-volunteer-payout-delay/README.md`](../../docs/research/01-volunteer-payout-delay/README.md) | 01: Volunteer payout delay |
| [`docs/research/02-ai-proof-trust/README.md`](../../docs/research/02-ai-proof-trust/README.md) | 02: AI proof trust |
| [`docs/research/03-agent-spend-safety/README.md`](../../docs/research/03-agent-spend-safety/README.md) | 03: Agent spend safety |
| [`docs/research/04-identity-ens/README.md`](../../docs/research/04-identity-ens/README.md) | 04: Identity with ENS |
| [`docs/research/05-dao-contributor-payments/README.md`](../../docs/research/05-dao-contributor-payments/README.md) | 05: DAO contributor payments |
| [`docs/research/competitors/README.md`](../../docs/research/competitors/README.md) | Competitors and prior art |
| [`docs/research/prize-requirements/README.md`](../../docs/research/prize-requirements/README.md) | Prize requirements (quoted) |
| [`docs/research/README.md`](../../docs/research/README.md) | research/ |
| [`docs/SCOPE.md`](../../docs/SCOPE.md) | SCOPE: Volpay in/out of scope and definition of done |
| [`docs/ui/design-tokens/README.md`](../../docs/ui/design-tokens/README.md) | ui/design-tokens |
| [`docs/ui/flows/README.md`](../../docs/ui/flows/README.md) | ui/flows |
| [`docs/ui/inspora-references/README.md`](../../docs/ui/inspora-references/README.md) | ui/inspora-references |
| [`docs/ui/README.md`](../../docs/ui/README.md) | ui/ |
| [`docs/ui/screens/README.md`](../../docs/ui/screens/README.md) | ui/screens |
| [`docs/workflow/01-reframe.md`](../../docs/workflow/01-reframe.md) | 1. Reframe |
| [`docs/workflow/02-plan.md`](../../docs/workflow/02-plan.md) | 2. Plan |
| [`docs/workflow/03-build.md`](../../docs/workflow/03-build.md) | 3. Build |
| [`docs/workflow/04-verify.md`](../../docs/workflow/04-verify.md) | 4. Verify |
| [`docs/workflow/05-pr-review.md`](../../docs/workflow/05-pr-review.md) | 5. PR review canvas |
| [`docs/workflow/06-continual-learning.md`](../../docs/workflow/06-continual-learning.md) | 6. Continual learning |
| [`docs/workflow/README.md`](../../docs/workflow/README.md) | workflow/ |
| [`docs/workflow/when-blocked.md`](../../docs/workflow/when-blocked.md) | When blocked: figure-it-out |
| [`FEEDBACK.md`](../../FEEDBACK.md) | ParticleCS / Bloxchain feedback placeholder |
| [`CONTRIBUTING.md`](../../CONTRIBUTING.md) | Commits, branches, PR standards for github.com/0xGp/volpay |
| [`.github/PULL_REQUEST_TEMPLATE.md`](../../.github/PULL_REQUEST_TEMPLATE.md) | PR template |
| [`.github/CODEOWNERS`](../../.github/CODEOWNERS) | Default CODEOWNERS (@0xGp) |
| [`.github/ISSUE_TEMPLATE/bug_report.md`](../../.github/ISSUE_TEMPLATE/bug_report.md) | Bug issue template |
| [`.github/ISSUE_TEMPLATE/feature_request.md`](../../.github/ISSUE_TEMPLATE/feature_request.md) | Feature issue template (scope gate) |
| [`lib/agents/README.md`](../../lib/agents/README.md) | lib/agents |
| [`lib/audit-log/README.md`](../../lib/audit-log/README.md) | lib/audit-log |
| [`lib/health/README.md`](../../lib/health/README.md) | lib/health |
| [`lib/observability/README.md`](../../lib/observability/README.md) | lib/observability |
| [`lib/organisers/README.md`](../../lib/organisers/README.md) | lib/organisers |
| [`lib/payouts/README.md`](../../lib/payouts/README.md) | lib/payouts |
| [`lib/proofs/README.md`](../../lib/proofs/README.md) | lib/proofs |
| [`lib/README.md`](../../lib/README.md) | Domain logic folders |
| [`lib/tasks/README.md`](../../lib/tasks/README.md) | lib/tasks |
| [`lib/verification/README.md`](../../lib/verification/README.md) | lib/verification |
| [`lib/workers/README.md`](../../lib/workers/README.md) | lib/workers |
| [`README.md`](../../README.md) | Volpay project README |
| [`scripts/lib/README.md`](../../scripts/lib/README.md) | scripts/lib |
| [`scripts/local/README.md`](../../scripts/local/README.md) | scripts/local |
| [`scripts/production/README.md`](../../scripts/production/README.md) | scripts/production |
| [`scripts/README.md`](../../scripts/README.md) | scripts/ |
| [`test/features/ens.spec.md`](../../test/features/ens.spec.md) | Test spec: ens |
| [`test/features/payouts.spec.md`](../../test/features/payouts.spec.md) | Test spec: payouts |
| [`test/features/proofs.spec.md`](../../test/features/proofs.spec.md) | Test spec: proofs |
| [`test/features/README.md`](../../test/features/README.md) | test/features |
| [`test/features/tasks.spec.md`](../../test/features/tasks.spec.md) | Test spec: tasks |
| [`test/features/verification.spec.md`](../../test/features/verification.spec.md) | Test spec: verification |
| [`test/migrations/README.md`](../../test/migrations/README.md) | test/migrations |
| [`test/README.md`](../../test/README.md) | test/ |
