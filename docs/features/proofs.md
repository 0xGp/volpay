# Feature: proofs

Worker submits proof for an **assigned** task (worker ENS set after market assign — [ADR 010](../decisions/010-marketplace-matching.md); not open pay-anyone). Unassigned listings cannot submit proof. MVP proof types:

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

Proof review (`/organiser/proofs/[id]`) is a client desk: receipt fields (not a raw JSON dump), the **full merge commit hash**, hard-fact rows, AI checklist, sticky validation debate. The hash is shown only when GitHub reports the pull request **merged**. **Pay bounty** asks the payout agent to request that bounty for that hash. There is no organiser reject control. **Rejected** appears only when the pull request is cancelled, deleted, or closed without a merge — then the desk shows no merge commit and no payment. Fail → the pay button stays disabled. Payee shown as GitHub profile + **ENSv2** (`pay → …`), never personal ENS.

Photo/link proofs stay organiser-review only (out of MVP AI checks).

## Implementation status (UI-first)

| Layer | Status |
|---|---|
| Mock types + fixtures (`MockGithubProofReceipt`, PR fixtures) | Present in `lib/mock/data.ts` |
| Mock hard-fact + signature verify | Present in `lib/mock/verify-proof.ts` (+ `verify-proof.selftest.ts`) |
| Worker submit UI | Dedicated **Submit** desk: sidebar → `/worker/submit` + `/worker/submit/[id]`. Two columns: **checklist** \| **multi-step sign proof receipt** (bound fields → PR+SHA → review & sign). Task detail is a **human** PR pipeline (enter PR # → auto merge SHA → **auto-save + organiser notify** when the merge commit SHA exists; agent watch-prs does the same). No URL paste. Submissions table + toasts on the submit page |
| Organiser create-task / proof review | Repo/issue + mock GitHub connect; review shows receipt JSON + live hard facts |
| `lib/github` hard facts + PR/user REST | Wired — fixture by default; live when `GITHUB_TOKEN` set |
| OAuth Connect + `/api/github/verify` + assign search API | Wired — OAuth when env set; mock Connect fallback; create-task search + submit verify call APIs |
| Production `lib/proofs` persistence / Drizzle identity map | Pending (after GitHub gate → ENS) |

- GitHub API / OAuth / PAT setup: [../research/06-github-org-bounty-proof/README.md](../research/06-github-org-bounty-proof/README.md)
- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 008](../decisions/008-github-security-bounty-proof.md), [ADR 004](../decisions/004-ai-verification-layers.md)
- Module: `lib/github` (REST + hard facts); `lib/proofs` (persistence later); UI mock under `lib/mock/`
- Tests: `test/features/proofs.spec.md`; `lib/mock/verify-proof.selftest.ts`; `lib/github/github.selftest.ts`
- Status: GitHub vertical started — hard facts + API routes (fixture/live)
- Evidence: `npx --yes tsx lib/github/github.selftest.ts` (fixture path)
