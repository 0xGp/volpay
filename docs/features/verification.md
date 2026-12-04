# Feature: verification

Hard fact checks (per proof type), then AI checklist verdict PASS/FAIL/UNSURE, then payout decision.

| Proof type | Hard facts (code) |
|---|---|
| `signed_check_in` | Signature valid, from desk lead, code not reused, task not paid before |
| `github_security_pr` | PR merged, matches task repo/issue binding, task not paid before |

Then AI checklist (volunteer checklist or security-fix checklist). Unsure / fail → no auto-pay; organiser review when required.

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 004](../decisions/004-ai-verification-layers.md), [ADR 008](../decisions/008-github-security-bounty-proof.md)
- Module: `lib/verification` (see [../reference/module-map.md](../reference/module-map.md))
- Tests: test/features/
- Status: not started
