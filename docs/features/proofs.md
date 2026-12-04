# Feature: proofs

Worker submits proof for an assigned task. MVP proof types:

1. **signed_check_in** — desk lead signs an EIP-712 check-in code (event volunteer).
2. **github_security_pr** — worker submits a GitHub PR URL; hard checks require merged PR tied to the task (developer security / bug bounty).

Photo/link proofs stay organiser-review only (out of MVP AI checks).

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 008](../decisions/008-github-security-bounty-proof.md)
- Module: `lib/proofs` (see [../reference/module-map.md](../reference/module-map.md))
- Tests: test/features/
- Status: not started
