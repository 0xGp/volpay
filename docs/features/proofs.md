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
2. **Signed receipt + ENSv2 payee** on the assigned task.
3. ~~AI checklist~~ — **not a money gate** (owner 6 Dec 2026). Stored verdict may remain for audit; it does not block pay.
4. **On-chain governance:** Bloxchain / ParticleCS Guard allowlist (payout agent requests only).

### Organiser validation debate (UI)

Proof review (`/organiser/proofs/[id]`): receipt fields, **full merge commit hash**, hard-fact rows, and a four-step gate ending in **Bloxchain governance**. No AI checklist panel. When hard facts pass, the payout agent may request. **Pay bounty** is the manual retry. **Rejected** only when the PR closed without a merge. Payee shown as GitHub profile + **ENSv2** (`pay → …`).

Photo/link proofs stay organiser-review only (out of MVP AI checks).

## Implementation status (UI-first)

| Layer | Status |
|---|---|
| Mock types + fixtures (`MockGithubProofReceipt`, PR fixtures) | Present in `lib/mock/data.ts` |
| Mock hard-fact + signature verify | Present in `lib/mock/verify-proof.ts` (+ `verify-proof.selftest.ts`) |
| Worker submit UI | Dedicated **Submit** desk remains as fallback. Primary path: Dev agent **auto-signs** the structured receipt when merge is detected (`watch-prs` or `POST …/pr` → `lib/proofs/auto-sign-on-merge.ts`). Receipt is stored live and shown on worker + organiser desks. No URL paste. |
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
