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
| [`db/schema.ts`](../../db/schema.ts) | Drizzle tables: workers, tasks, task_claims, proofs, payouts, desk_notifications |
| [`drizzle.config.ts`](../../drizzle.config.ts) | Drizzle Kit config |
| [`lib/db.ts`](../../lib/db.ts) | Postgres + Drizzle client |
| [`lib/tasks/tasks.ts`](../../lib/tasks/tasks.ts) | Live market list/create/assign/get/update tasks |
| [`lib/tasks/checklist-format.ts`](../../lib/tasks/checklist-format.ts) | Paste `A / B / C` → one checklist item per line |
| [`lib/tasks/checklist-format.selftest.ts`](../../lib/tasks/checklist-format.selftest.ts) | Checklist paste formatter self-test |
| [`lib/tasks/tasks.selftest.ts`](../../lib/tasks/tasks.selftest.ts) | Live DB self-test (incl. market listing) |
| [`lib/claims/README.md`](../../lib/claims/README.md) | lib/claims |
| [`lib/claims/claims.ts`](../../lib/claims/claims.ts) | Market claims create/list/accept/reject + agent takeover + worker claims join |
| [`lib/claims/capacity.ts`](../../lib/claims/capacity.ts) | Agent max 2/day + max 2 unresolved |
| [`lib/claims/capacity.selftest.ts`](../../lib/claims/capacity.selftest.ts) | Capacity rule unit self-test |
| [`lib/claims/claims.selftest.ts`](../../lib/claims/claims.selftest.ts) | Market list → claim → assign self-test |
| [`lib/market/README.md`](../../lib/market/README.md) | lib/market tags |
| [`lib/market/tags.ts`](../../lib/market/tags.ts) | Free-typed tags, max 3, slug normalize + rules match |
| [`lib/market/tags.selftest.ts`](../../lib/market/tags.selftest.ts) | Tag normalize + match self-test |
| [`lib/market/board-filter.ts`](../../lib/market/board-filter.ts) | Dashboard status filters + counts |
| [`lib/market/board-filter.selftest.ts`](../../lib/market/board-filter.selftest.ts) | Board filter unit self-test |
| [`components/ui/market-tag-picker.tsx`](../../components/ui/market-tag-picker.tsx) | Type-to-chip tag input (max 3) |
| [`components/ui/board-status-filter.tsx`](../../components/ui/board-status-filter.tsx) | Board filter chip row (claims → paid) |
| [`components/identity/agent-setup-fields.tsx`](../../components/identity/agent-setup-fields.tsx) | Shared agent tag/portfolio fields |
| [`app/worker/profile/page.tsx`](../../app/worker/profile/page.tsx) | Worker Profile: edit agent + Start agent |
| [`app/api/workers/me/takeover/route.ts`](../../app/api/workers/me/takeover/route.ts) | POST agent Take over (tag overlap claims) |
| [`docs/decisions/010-marketplace-matching.md`](../decisions/010-marketplace-matching.md) | ADR 010: market matching; money rules KEEP |
| [`docs/features/market-board.md`](../features/market-board.md) | Market board feature doc |
| [`app/api/claims/route.ts`](../../app/api/claims/route.ts) | GET pending market claims |
| [`app/api/claims/[id]/accept/route.ts`](../../app/api/claims/[id]/accept/route.ts) | POST accept claim → assign |
| [`app/api/claims/[id]/reject/route.ts`](../../app/api/claims/[id]/reject/route.ts) | POST reject claim |
| [`app/api/tasks/[id]/claims/route.ts`](../../app/api/tasks/[id]/claims/route.ts) | GET/POST claims on a task |
| [`app/api/tasks/[id]/watch-prs/route.ts`](../../app/api/tasks/[id]/watch-prs/route.ts) | GET agent PR watch: save merge SHA + auto-sign receipt for both desks |
| [`lib/proofs/auto-sign-on-merge.ts`](../../lib/proofs/auto-sign-on-merge.ts) | Dev agent builds + stores signed GitHub receipt on merge |
| [`lib/proofs/auto-sign-on-merge.selftest.ts`](../../lib/proofs/auto-sign-on-merge.selftest.ts) | Receipt signature binding self-test |
| [`lib/proofs/proofs.ts`](../../lib/proofs/proofs.ts) | Live proof submit/get |
| [`lib/workers/workers.ts`](../../lib/workers/workers.ts) | Live GitHub↔ENS worker identity |
| [`lib/notifications/notifications.ts`](../../lib/notifications/notifications.ts) | Live desk notifications create/list/mark-all-read |
| [`lib/notifications/notifications.selftest.ts`](../../lib/notifications/notifications.selftest.ts) | Desk notifications self-test |
| [`lib/live/use-live-tasks.ts`](../../lib/live/use-live-tasks.ts) | Client hook for `/api/tasks` |
| [`lib/live/optimistic-task.ts`](../../lib/live/optimistic-task.ts) | sessionStorage bridge: create-task → board optimistic pin |
| [`components/ui/skeleton.tsx`](../../components/ui/skeleton.tsx) | Shared pulse: CardSkeleton, ProfileSkeleton, IdentityCardSkeleton, StatRowSkeleton |
| [`components/ui/task-board-skeleton.tsx`](../../components/ui/task-board-skeleton.tsx) | Organiser board pulse skeleton (uses CardSkeleton) |
| [`lib/live/use-live-notifications.ts`](../../lib/live/use-live-notifications.ts) | Client hook for `/api/notifications` |
| [`lib/live/use-agent-status.ts`](../../lib/live/use-agent-status.ts) | Poll worker/organiser agent on + mode hints for CLI |
| [`lib/agents/modes.ts`](../../lib/agents/modes.ts) | Organiser payout / Particle Guard toggles (wake on proof) |
| [`lib/agents/modes.selftest.ts`](../../lib/agents/modes.selftest.ts) | Agent mode env parse self-test |
| [`app/api/organiser/agent-modes/route.ts`](../../app/api/organiser/agent-modes/route.ts) | GET/PATCH organiser agent modes |
| [`lib/wallet/tx-link.ts`](../../lib/wallet/tx-link.ts) | Sepolia tx URL / short hash / linkify helpers |
| [`lib/wallet/tx-link.selftest.ts`](../../lib/wallet/tx-link.selftest.ts) | Tx link helper self-test |
| [`components/ui/tx-hash-text.tsx`](../../components/ui/tx-hash-text.tsx) | Clickable Sepolia tx hash + linkified body text |
| [`lib/agents/cli-lines.ts`](../../lib/agents/cli-lines.ts) | Build agent CLI stream lines from desk notifications |
| [`lib/agents/cli-lines.selftest.ts`](../../lib/agents/cli-lines.selftest.ts) | Agent CLI line builder self-test |
| [`components/layout/agent-cli-panel.tsx`](../../components/layout/agent-cli-panel.tsx) | Top-right agent CLI dropdown (terminal stream) |
| [`docs/features/worker-human-pr-pipeline.md`](../features/worker-human-pr-pipeline.md) | Human PR # → auto merge SHA → organiser notify |
| [`test/features/worker-human-pr-pipeline.spec.md`](../../test/features/worker-human-pr-pipeline.spec.md) | Spec: human PR pipeline |
| [`app/api/tasks/route.ts`](../../app/api/tasks/route.ts) | GET/POST live tasks |
| [`app/api/tasks/[id]/route.ts`](../../app/api/tasks/[id]/route.ts) | GET/PATCH one task + proof |
| [`app/api/tasks/[id]/pr/route.ts`](../../app/api/tasks/[id]/pr/route.ts) | POST record merged PR + notify organiser |
| [`app/api/notifications/route.ts`](../../app/api/notifications/route.ts) | GET live desk notifications; POST marks all read |
| [`app/api/proofs/route.ts`](../../app/api/proofs/route.ts) | GET/POST proofs (live GH hard facts) |
| [`app/api/payouts/route.ts`](../../app/api/payouts/route.ts) | GET payout agent requests |
| [`app/api/tasks/[id]/payout/route.ts`](../../app/api/tasks/[id]/payout/route.ts) | GET/POST payout request for a merged pull request |
| [`app/api/workers/me/route.ts`](../../app/api/workers/me/route.ts) | Connected worker + their tasks |
| [`deploy/README.md`](../../deploy/README.md) | Vercel and VPS deploy notes |
| [`.vercelignore`](../../.vercelignore) | Files left out of the Vercel upload |
| [`docs/architecture.md`](../../docs/architecture.md) | System architecture: Next.js app, lib domains, chain |
| [`docs/phases/README.md`](../../docs/phases/README.md) | Build phases after UI-first |
| [`docs/phases/02-functionality-github-ens-assign.md`](../../docs/phases/02-functionality-github-ens-assign.md) | Phase 02: GitHub search → exclusive ENSv2 assign → notify |
| [`docs/phases/03-deadline-build-order.md`](../../docs/phases/03-deadline-build-order.md) | Deadline order: GH → ENS → chain → Uniswap → live/debug → ship → landing last |
| [`docs/ui/landing-spade-frames.md`](../../docs/ui/landing-spade-frames.md) | Spade video frame map → Volpay landing sections |
| [`components/landing/landing-page.tsx`](../../components/landing/landing-page.tsx) | Marketing landing (frames + scroll reveal) |
| [`components/landing/hero-graph.tsx`](../../components/landing/hero-graph.tsx) | Soft node-graph SVG for header / hero backdrop |
| [`components/landing/product-shots.tsx`](../../components/landing/product-shots.tsx) | Framed dashboard screenshots (board, ENS, Bloxchain) |
| [`components/landing/role-join-modal.tsx`](../../components/landing/role-join-modal.tsx) | Open app: developer / organiser modal |
| [`components/landing/scroll-reveal.tsx`](../../components/landing/scroll-reveal.tsx) | GSAP ScrollTrigger reveal |
| [`lib/landing/role-preference.ts`](../../lib/landing/role-preference.ts) | Persist landing role in localStorage |
| [`public/landing/shots/`](../../public/landing/shots/) | Captured organiser desk PNGs for landing product section |
| [`docs/decisions/000-product-name.md`](../../docs/decisions/000-product-name.md) | ADR 000: product name Volpay (Accepted) |
| [`docs/decisions/001-stack.md`](../../docs/decisions/001-stack.md) | ADR 001: Next.js App Router + Drizzle + Vercel (Accepted) |
| [`docs/decisions/002-ensv2-sepolia.md`](../../docs/decisions/002-ensv2-sepolia.md) | ADR 002: ENSv2 on Sepolia for identity |
| [`docs/decisions/003-bloxchain-governed-account.md`](../../docs/decisions/003-bloxchain-governed-account.md) | ADR 003: Bloxchain (ParticleCS) governed account as treasury |
| [`docs/decisions/004-ai-verification-layers.md`](../../docs/decisions/004-ai-verification-layers.md) | ADR 004: AI verification in three layers |
| [`docs/decisions/005-relay-broadcaster.md`](../../docs/decisions/005-relay-broadcaster.md) | ADR 005: Relay holds the Broadcaster key only |
| [`docs/decisions/006-database.md`](../../docs/decisions/006-database.md) | ADR 006: Database |
| [`docs/decisions/007-scope-lock.md`](../../docs/decisions/007-scope-lock.md) | ADR 007: Scope lock and supervisor gate |
| [`docs/decisions/008-github-security-bounty-proof.md`](../../docs/decisions/008-github-security-bounty-proof.md) | ADR 008: GitHub security / bug-bounty proof + signed receipt amendment (Accepted) |
| [`docs/decisions/009-uniswap-treasury-fund.md`](../../docs/decisions/009-uniswap-treasury-fund.md) | ADR 009: Uniswap treasury fund rail (Accepted) |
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
| [`docs/features/swaps.md`](../../docs/features/swaps.md) | Feature: Uniswap treasury fund swaps |
| [`docs/features/proofs.md`](../../docs/features/proofs.md) | Feature: proofs |
| [`docs/features/ai-agents.md`](../../docs/features/ai-agents.md) | Hackathon theme: proof-verifier + payout agent |
| [`docs/features/README.md`](../../docs/features/README.md) | features/ |
| [`docs/features/tasks.md`](../../docs/features/tasks.md) | Feature: tasks |
| [`docs/features/verification.md`](../../docs/features/verification.md) | Feature: verification |
| [`docs/NEEDS.md`](../../docs/NEEDS.md) | What 0xGp (owner) must provide or set up (no secrets) |
| [`docs/operations/git-and-pr-standards.md`](../../docs/operations/git-and-pr-standards.md) | Conventional Commits, PR rules, branch protection |
| [`docs/operations/local-setup.md`](../../docs/operations/local-setup.md) | Local setup (placeholder) |
| [`docs/operations/README.md`](../../docs/operations/README.md) | operations/ |
| [`docs/operations/sepolia-demo.md`](../../docs/operations/sepolia-demo.md) | Sepolia demo runbook (draft) |
| [`docs/operations/submission-checklist.md`](../../docs/operations/submission-checklist.md) | Submission checklist |
| [`docs/operations/submission-info.md`](../../docs/operations/submission-info.md) | Submission info: how AI is used, and build-tool attribution |
| [`docs/operations/judging-stand.md`](../../docs/operations/judging-stand.md) | Judging stand: five Agentic Markets criteria |
| [`test/features/judging-stand.spec.md`](../../test/features/judging-stand.spec.md) | Spec: info doc and judging stand stay honest |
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
| [`docs/research/06-github-org-bounty-proof/README.md`](../../docs/research/06-github-org-bounty-proof/README.md) | 06: GitHub org bounty proof (API, OAuth, PAT, env) |
| [`docs/research/07-openai-proof-verifier/README.md`](../../docs/research/07-openai-proof-verifier/README.md) | 07: OpenAI proof-verifier integration (Structured Outputs, env) |
| [`docs/research/08-uniswap-bloxchain-treasury/README.md`](../../docs/research/08-uniswap-bloxchain-treasury/README.md) | 08: Uniswap + Bloxchain treasury fund rail |
| [`docs/research/08-uniswap-bloxchain-treasury/parallel-research.md`](../../docs/research/08-uniswap-bloxchain-treasury/parallel-research.md) | 08: Parallel deep-research raw report |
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
| [`lib/ens/README.md`](../../lib/ens/README.md) | Live Sepolia ENS resolve |
| [`lib/ens/config.ts`](../../lib/ens/config.ts) | Sepolia RPC + Universal Resolver |
| [`lib/ens/resolve.ts`](../../lib/ens/resolve.ts) | resolveEnsName + reverse + getEnsResolverAddress via viem |
| [`lib/ens/write-client.ts`](../../lib/ens/write-client.ts) | Browser Permissioned Resolver setAddress for assign |
| [`lib/ens/ens.selftest.ts`](../../lib/ens/ens.selftest.ts) | ENS generation + resolve self-test |
| [`lib/wallet/connect-client.ts`](../../lib/wallet/connect-client.ts) | Browser wallet connect + auto Sepolia switch (EIP-1193) |
| [`lib/wallet/balance.ts`](../../lib/wallet/balance.ts) | Live Sepolia ETH + optional payout ERC-20 balance |
| [`app/api/wallet/balance/route.ts`](../../app/api/wallet/balance/route.ts) | GET live wallet balance |
| [`lib/live/use-live-wallet-balance.ts`](../../lib/live/use-live-wallet-balance.ts) | Client poll for `/api/wallet/balance` |
| [`lib/wallet/connect-client.selftest.ts`](../../lib/wallet/connect-client.selftest.ts) | Sepolia chain constant self-test |
| [`app/api/ens/resolve/route.ts`](../../app/api/ens/resolve/route.ts) | GET live ENS resolve / generate from GitHub |
| [`app/api/identity/link/route.ts`](../../app/api/identity/link/route.ts) | GET/POST/DELETE identity; organiser ENS / worker wallet → GitHub |
| [`app/api/workers/by-github/route.ts`](../../app/api/workers/by-github/route.ts) | Organiser lookup of worker payout address by GitHub login |
| [`scripts/clear-organiser-identity.ts`](../../scripts/clear-organiser-identity.ts) | CLI clear organiser identity rows for re-link |
| [`scripts/clear-worker-capacity.ts`](../../scripts/clear-worker-capacity.ts) | CLI reset Take over capacity (unresolved + daily pickups → 0) |
| [`scripts/clear-seed-data.ts`](../../scripts/clear-seed-data.ts) | CLI wipe demo tasks/claims/payouts/notes + fixture workers |
| [`scripts/list-workers.ts`](../../scripts/list-workers.ts) | CLI list worker identity rows |
| [`scripts/set-ens-subname-addr.ts`](../../scripts/set-ens-subname-addr.ts) | Write ENSv2 Permissioned Resolver addr for a subname (Sepolia) |
| [`lib/payouts/decide.ts`](../../lib/payouts/decide.ts) | Pure payout-agent decision from merge SHA |
| [`lib/payouts/payouts.ts`](../../lib/payouts/payouts.ts) | Persist payout request; clear unpaid rows when the PR is closed |
| [`lib/payouts/payouts.selftest.ts`](../../lib/payouts/payouts.selftest.ts) | Decision self-test |
| [`lib/github/pull-life.ts`](../../lib/github/pull-life.ts) | Classify a pull as merged, open, or rejected |
| [`lib/swaps/README.md`](../../lib/swaps/README.md) | lib/swaps (Uniswap treasury fund) |
| [`lib/github/README.md`](../../lib/github/README.md) | GitHub domain overview (fixture vs live) |
| [`lib/github/config.ts`](../../lib/github/config.ts) | GITHUB_TOKEN / mode config (no secret logging) |
| [`lib/github/rest.ts`](../../lib/github/rest.ts) | Native fetch GitHub REST helper |
| [`lib/github/types.ts`](../../lib/github/types.ts) | Receipt / PR snapshot / hard-fact types |
| [`lib/github/pulls.ts`](../../lib/github/pulls.ts) | PR snapshot fixture + live Get Pull Request |
| [`lib/github/hard-facts.ts`](../../lib/github/hard-facts.ts) | ADR 008 hard-fact checks from PR snapshot |
| [`lib/github/users.ts`](../../lib/github/users.ts) | User search (fixture or live) |
| [`lib/github/index.ts`](../../lib/github/index.ts) | GitHub domain exports |
| [`lib/github/github.selftest.ts`](../../lib/github/github.selftest.ts) | Self-test for fixture hard facts + issue parse |
| [`lib/github/oauth.ts`](../../lib/github/oauth.ts) | OAuth App authorize + code exchange + /user |
| [`lib/github/oauth-state.ts`](../../lib/github/oauth-state.ts) | OAuth `state` encode/decode + Connect modal return path |
| [`lib/github/oauth-state.selftest.ts`](../../lib/github/oauth-state.selftest.ts) | Self-test for Connect modal OAuth state |
| [`lib/github/session.ts`](../../lib/github/session.ts) | httpOnly Connect cookie (login + role, no token) |
| [`lib/github/connect-client.ts`](../../lib/github/connect-client.ts) | Browser OAuth-or-mock Connect helpers |
| [`components/identity/connect-identity-context.tsx`](../../components/identity/connect-identity-context.tsx) | Open/close Connect modal; OAuth `?connect=1` reopen |
| [`components/identity/connect-identity-modal.tsx`](../../components/identity/connect-identity-modal.tsx) | GitHub → viem wallet → link → done modal |
| [`components/identity/connect-identity-root.tsx`](../../components/identity/connect-identity-root.tsx) | Desk wrapper: provider + Connect modal |
| [`lib/github/assign-map.ts`](../../lib/github/assign-map.ts) | GitHub login → auto org ENSv2 map for assign UI |
| [`lib/github/org-ens.ts`](../../lib/github/org-ens.ts) | Org parent + `{githubLogin}.{parent}` payee helper |
| [`lib/github/urls.ts`](../../lib/github/urls.ts) | Repo / issue / compare / PR deep links |
| [`lib/github/issues.ts`](../../lib/github/issues.ts) | Create live GitHub issues for create-task |
| [`app/api/github/issues/route.ts`](../../app/api/github/issues/route.ts) | POST create issue (organiser OAuth or PAT) |
| [`app/api/github/README.md`](../../app/api/github/README.md) | GitHub API routes |
| [`app/api/github/pulls/[owner]/[repo]/[number]/route.ts`](../../app/api/github/pulls/[owner]/[repo]/[number]/route.ts) | GET normalized PR snapshot |
| [`app/api/github/users/route.ts`](../../app/api/github/users/route.ts) | GET user search `?q=` |
| [`app/api/github/verify/route.ts`](../../app/api/github/verify/route.ts) | POST hard-fact verify |
| [`app/api/github/me/route.ts`](../../app/api/github/me/route.ts) | GET/DELETE Connect session |
| [`app/api/github/oauth/start/route.ts`](../../app/api/github/oauth/start/route.ts) | OAuth start redirect |
| [`app/api/github/callback/route.ts`](../../app/api/github/callback/route.ts) | OAuth callback |
| [`app/api/github/repos/route.ts`](../../app/api/github/repos/route.ts) | GET organiser repos (live OAuth or fixture) |
| [`lib/github/repos.ts`](../../lib/github/repos.ts) | List user/org repos for create-task import |
| [`lib/mock/data.ts`](../../lib/mock/data.ts) | Mock tasks/proofs/payouts/ENS (+ avatar/displayName) + `getEnsProfile` + receipt fixtures |
| [`lib/mock/session-store.ts`](../../lib/mock/session-store.ts) | Browser session mock: createAssignedTask, Connect GitHub → deliver assignment notifies |
| [`lib/mock/session-store.selftest.ts`](../../lib/mock/session-store.selftest.ts) | Self-test: assign → Connect → bell notify |
| [`lib/mock/ens-profile.selftest.ts`](../../lib/mock/ens-profile.selftest.ts) | Self-test for mock ENS avatar profiles |
| [`lib/mock/worker-flow.selftest.ts`](../../lib/mock/worker-flow.selftest.ts) | Self-test for GitHub worker flow mock (notify / wallet / agent) |
| [`lib/mock/verify-proof.ts`](../../lib/mock/verify-proof.ts) | Mock hard-fact + signature verify for GitHub proof receipts |
| [`lib/mock/verify-proof.selftest.ts`](../../lib/mock/verify-proof.selftest.ts) | Runnable self-test for mock GitHub receipt verification |
| [`app/board/page.tsx`](../../app/board/page.tsx) | Public guest read-only task board |
| [`app/board/layout.tsx`](../../app/board/layout.tsx) | Guest AppShell for `/board` |
| [`public/avatars/`](../../public/avatars/) | Mock ENS avatar SVGs (amaka, tunde, payout, volpay) |
| [`components/ui/avatar.tsx`](../../components/ui/avatar.tsx) | ENS/worker avatar with initials fallback |
| [`app/organiser/proofs/[id]/page.tsx`](../../app/organiser/proofs/[id]/page.tsx) | Proof review: merge commit when the PR is merged; rejected only when the PR is closed or deleted |
| [`app/organiser/tasks/new/page.tsx`](../../app/organiser/tasks/new/page.tsx) | Create task; Save loader → stash optimistic → `/organiser` |
| [`app/organiser/settings/page.tsx`](../../app/organiser/settings/page.tsx) | Organiser settings: identity and payout agents, light only |
| [`app/worker/settings/page.tsx`](../../app/worker/settings/page.tsx) | Worker settings: GitHub and payout wallet, light only |
| [`components/brand/usdc-mark.tsx`](../../components/brand/usdc-mark.tsx) | MockUSDC / USDC-style mark for wallet UI |
| [`components/ui/wallet-send.tsx`](../../components/ui/wallet-send.tsx) | Wallet balance + Send funds (mock) |
| [`components/ui/swap-modal.tsx`](../../components/ui/swap-modal.tsx) | Blurred Uniswap swap modal (ETH↔USDC GSAP) |
| [`app/worker/tasks/[id]/page.tsx`](../../app/worker/tasks/[id]/page.tsx) | Worker human PR pipeline (PR # → auto SHA → auto-save + organiser notify); links to Submit |
| [`app/worker/submit/page.tsx`](../../app/worker/submit/page.tsx) | Worker Submit hub (sidebar) |
| [`app/worker/submit/[id]/page.tsx`](../../app/worker/submit/[id]/page.tsx) | Checklist + multi-step sign proof receipt (2-col) |
| [`app/worker/claims/page.tsx`](../../app/worker/claims/page.tsx) | Worker claims table (Pending / Assigned / Declined) |
| [`app/worker/payouts/page.tsx`](../../app/worker/payouts/page.tsx) | Worker payments-received table (ENSv2 payee) |
| [`components/layout/app-shell.tsx`](../../components/layout/app-shell.tsx) | Dashboard shell: logo-only brand, Lucide nav, switch icon in sidebar, no theme toggle |
| [`components/layout/nav-account.tsx`](../../components/layout/nav-account.tsx) | Top-right: agent CLI + bell + avatar; worker secondary = truncated wallet |
| [`lib/wallet/format-address.ts`](../../lib/wallet/format-address.ts) | `truncateAddress` for worker/organiser profile chrome |
| [`lib/wallet/format-address.selftest.ts`](../../lib/wallet/format-address.selftest.ts) | Self-test for `truncateAddress` |
| [`lib/bloxchain/mint-account.ts`](../../lib/bloxchain/mint-account.ts) | Mint Sepolia BasicAccount via official BasicFactory |
| [`lib/bloxchain/mint-account.selftest.ts`](../../lib/bloxchain/mint-account.selftest.ts) | Offline catalog address self-test |
| [`scripts/deploy-bloxchain-account.ts`](../../scripts/deploy-bloxchain-account.ts) | Deploy BasicAccount; writes `BLOXCHAIN_ACCOUNT_ADDRESS` |
| [`scripts/read-bloxchain-account.ts`](../../scripts/read-bloxchain-account.ts) | Read-only Owner / Broadcaster / Recovery for minted account |
| [`components/brand/logo-mark.tsx`](../../components/brand/logo-mark.tsx) | Logo mark only (no wordmark) |
| [`public/brand/volpay-mark.svg`](../../public/brand/volpay-mark.svg) | Primary logo SVG |
| [`public/brand/volpay-mark.png`](../../public/brand/volpay-mark.png) | Logo PNG 1024² (rasterized from SVG) |
| [`public/brand/volpay-mark-512.png`](../../public/brand/volpay-mark-512.png) | Logo PNG 512² |
| [`public/brand/volpay-logo-mark.jpg`](../../public/brand/volpay-logo-mark.jpg) | Raster logo for docs/pitch |
| [`docs/brand/brand-identity.md`](../brand/brand-identity.md) | Volpay visual identity brief |
| [`docs/brand/SKILL.md`](../brand/SKILL.md) | brand-identity skill (source for logo brief) |
| [`components/ui/chip.tsx`](../../components/ui/chip.tsx) | Shared flat chip + bordered data-row primitives |
| [`components/ui/data-table.tsx`](../../components/ui/data-table.tsx) | Clean bordered table shell + Th/Td/Tr |
| [`components/ui/status-badge.tsx`](../../components/ui/status-badge.tsx) | Status / payout / verdict / claim / kind pills, plus submission status pills |
| [`components/ui/toast.tsx`](../../components/ui/toast.tsx) | Top-left slide-in success and error toasts |
| [`.cursor/rules/ship-through-dev.mdc`](../../.cursor/rules/ship-through-dev.mdc) | Always-on rule: docs, work branch, merge to `dev` before `main` |
| [`components/motion/page-enter.tsx`](../../components/motion/page-enter.tsx) | GSAP page enter |
| [`components/motion/pressable.tsx`](../../components/motion/pressable.tsx) | GSAP press/hover control |
| [`components/ui/task-card.tsx`](../../components/ui/task-card.tsx) | Shared organiser/worker task summary card |
| [`components/ui/masonry.tsx`](../../components/ui/masonry.tsx) | Pinterest masonry: three columns of uneven pins on dashboards |
| [`components/theme/theme-provider.tsx`](../../components/theme/theme-provider.tsx) | Locks the document to light mode |
| [`lib/theme/README.md`](../../lib/theme/README.md) | Light-mode lock notes |
| [`lib/theme/lock-light.ts`](../../lib/theme/lock-light.ts) | Removes the dark class and saved theme |
| [`lib/theme/lock-light.selftest.ts`](../../lib/theme/lock-light.selftest.ts) | Self-test for the light-mode lock |
| [`package.json`](../../package.json) | Next.js 15, GSAP, Geist, Tailwind |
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
| [`test/features/swaps.spec.md`](../../test/features/swaps.spec.md) | Test spec: Uniswap treasury fund swaps |
| [`test/features/proofs.spec.md`](../../test/features/proofs.spec.md) | Test spec: proofs |
| [`test/features/README.md`](../../test/features/README.md) | test/features |
| [`test/features/tasks.spec.md`](../../test/features/tasks.spec.md) | Test spec: tasks |
| [`test/features/verification.spec.md`](../../test/features/verification.spec.md) | Test spec: verification |
| [`test/migrations/README.md`](../../test/migrations/README.md) | test/migrations |
| [`test/README.md`](../../test/README.md) | test/ |
