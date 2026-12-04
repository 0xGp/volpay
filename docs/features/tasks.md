# Feature: tasks

Organiser creates a task with checklist, **proof type** (`signed_check_in` \| `github_security_pr`), fixed bounty, and worker ENS name.

- Event path: volunteer check-in tasks.
- Developer path: assigned security / bug-bounty tasks (GitHub repo/issue fields as needed for proof binding).

Not an open marketplace: worker is assigned at create (owner choice A).

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 008](../decisions/008-github-security-bounty-proof.md)
- Module: `lib/tasks` (see [../reference/module-map.md](../reference/module-map.md))
- Tests: test/features/
- Status: not started
