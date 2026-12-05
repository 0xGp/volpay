# Test spec: verification

Failed hard fact → never auto-pay PASS; UNSURE → organiser review. GitHub hard facts run on the signed receipt (signature, merge, SHA, repo/issue, ENS, not paid before).

| ID | Given | When | Then |
|---|---|---|---|
| VERIFICATION-1 | Valid `tsk_02` receipt + task | `verifyGithubProof(receipt, task)` | `signatureOk === true`, `allHardFactsPass === true` |
| VERIFICATION-2 | Receipt with forged signature | `verifyGithubReceiptSignature` / `verifyGithubProof` | Signature fact fails; overall not auto-pay |
| VERIFICATION-3 | Receipt with `repo: "evil/other"` (re-signed) | `checkGithubHardFacts` | **Repo matches task** fails |
| VERIFICATION-4 | `tsk_08` receipt + task status `paid` | `checkGithubHardFacts` | **Task not paid before** fails |
| VERIFICATION-5 | Organiser opens `/organiser/proofs/tsk_02` | Page renders | Receipt JSON, signature status, hard-fact pills from verifier, AI verdict `unsure` |
| VERIFICATION-6 | All hard facts pass | AI checklist on merge commit | PASS / FAIL / UNSURE + reasons; only PASS + small + listed → auto-pay |

## Automated selftest

```bash
npx --yes tsx lib/mock/verify-proof.selftest.ts
```

Expect: `VERIFIED: verify-proof.selftest passed (N checks)`.
