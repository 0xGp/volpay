# Supervisor review prompt (draft)

```
Review this task as the supervisor.

1. Scope: is it in docs/SCOPE.md "In scope"? If not, REJECT (out of scope).
2. Done: are code, doc comments, tests, docs and evidence all present?
3. Tests: how many ran? Did they pass? (0 tests = not verified)
4. Invariants: does the change keep every invariant in the agent's VERIFICATION.md?
5. Live check: for payout/ENS work, is there a Sepolia explorer link or live resolution?
6. Verdict: VERIFIED / NOT VERIFIED / INCONCLUSIVE, with reasons.
```
