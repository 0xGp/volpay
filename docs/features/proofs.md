# Feature: proofs

Worker submits proof for an **assigned** task (worker ENS set at create — not an open marketplace). MVP proof types:

1. **signed_check_in** — thin second path for the SCOPE demo criterion. Desk lead signs an EIP-712 check-in message (event volunteer).
2. **github_security_pr** — **core narrative**: GitHub org bounties + ENS. Worker submits a **structured digital proof receipt** + EIP-712-style worker signature. A PR **URL alone is not proof**.

## GitHub proof receipt (target model)

| Field | Role |
|---|---|
| `repo` | Bound repo (must match task) |
| `prNumber` | Pull request number |
| `mergeCommitSha` | Merge commit SHA (must match GitHub / fixture) |
| `issue` | Linked issue (must match task binding) |
| `workerEns` | Worker ENS (must match assigned task worker) |
| `taskId` | Task id the receipt closes |
| `signedAt` | Signing timestamp |
| `signature` | Worker EIP-712-style signature over the fields above |

Organiser mock-connects a GitHub org/repo (`MOCK_CONNECTED_GITHUB` in UI-first), creates a bounty from an issue/PR, and **assigns** a worker ENS.

## Verify path (ADR 004 layers)

1. **Hard facts (code):** signature binds receipt fields; PR merged; SHA match; repo/issue bind to task; worker ENS resolves and matches assignment; task not paid before.
2. **AI checklist:** verdict on the merge commit / security-fix checklist (pass / fail / unsure + reasons).
3. **On-chain money rules:** Bloxchain allowlist payout (payout agent requests only).

### Organiser validation debate (UI)

Proof review (`/organiser/proofs/[id]`) shows a **gate summary**: hard facts pass/fail + AI pass/fail/unsure → “Gate passed” or “Gate held” with reason. Unsure → organiser approve/reject. Fail → cannot auto-approve. Payee shown as GitHub profile + **ENSv2** (`pay → …`), never personal ENS.

Photo/link proofs stay organiser-review only (out of MVP AI checks).

## Implementation status (UI-first)

| Layer | Status |
|---|---|
| Mock types + fixtures (`MockGithubProofReceipt`, PR fixtures) | Present in `lib/mock/data.ts` |
| Mock hard-fact + signature verify | Present in `lib/mock/verify-proof.ts` (+ `verify-proof.selftest.ts`) |
| Worker submit UI | Structured receipt fields + mock **Sign & submit** (`app/worker/tasks/[id]`) — no URL paste. Each agent or worker submit adds a table row (date, time, organiser subagent `payout.volpay.eth`, status pill pending / approved / rejected). Success and error messages slide in from the top left |
| Organiser create-task / proof review | Repo/issue + mock GitHub connect; review shows receipt JSON + live hard facts |
| Production `lib/proofs` / live GitHub OAuth | Not wired — fixtures + mock EIP-712 for demo (SCOPE cut list #2) |

- GitHub API / OAuth / PAT setup: [../research/06-github-org-bounty-proof/README.md](../research/06-github-org-bounty-proof/README.md)
- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 008](../decisions/008-github-security-bounty-proof.md), [ADR 004](../decisions/004-ai-verification-layers.md)
- Module: `lib/proofs` (production); UI-first mock under `lib/mock/` (see [../reference/module-map.md](../reference/module-map.md))
- Tests: `test/features/proofs.spec.md`; mock self-test `lib/mock/verify-proof.selftest.ts`
- Status: UI-first receipt model in place; production domain modules pending
- Evidence: `npx --yes tsx lib/mock/verify-proof.selftest.ts` → VERIFIED (11 checks), 2026-05-03
