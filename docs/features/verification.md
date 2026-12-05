# Feature: verification

Three layers ([ADR 004](../decisions/004-ai-verification-layers.md)): hard fact checks → AI checklist verdict → on-chain money rules / payout decision.

OpenAI integration research: [../research/07-openai-proof-verifier/README.md](../research/07-openai-proof-verifier/README.md).

| Proof type | Hard facts (code) |
|---|---|
| `signed_check_in` | Signature valid, from desk lead, code not reused, task not paid before |
| `github_security_pr` | Worker signature on structured receipt; PR merged; `mergeCommitSha` match; repo/issue bind to task; worker ENS resolves + matches assignment; task not paid before |

A pasted PR **URL is not** a hard fact and is not accepted as proof.

Then AI checklist (volunteer checklist or security-fix checklist on the **merge commit**). Unsure / fail → no auto-pay; organiser review when required. Pass + small + listed → Bloxchain allowlist payout path.

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 004](../decisions/004-ai-verification-layers.md), [ADR 008](../decisions/008-github-security-bounty-proof.md)
- Module: `lib/verification` (production); UI-first mock: `lib/mock/verify-proof.ts`
- Tests: `test/features/verification.spec.md`; `lib/mock/verify-proof.selftest.ts`
- Status: mock hard-fact verify started; production `lib/verification` pending
