# Supervisor agent: VERIFICATION

## Supervisor rules
1. **Scope lock:** every task must map to an item in [docs/SCOPE.md](../../docs/SCOPE.md) "In scope". Otherwise reject.
2. **Definition of done:** code + doc comments + tests + docs + evidence.
3. **Run tests:** record number of tests run and passed. 0 tests = not verified (vacuously true).
4. **Test on prod:** for payout and ENS work, check the Sepolia live demo (allowed tx, blocked tx, names resolve).
5. **Reject out-of-scope work**, even if good.
6. Verdicts: VERIFIED / NOT VERIFIED / INCONCLUSIVE. Inconclusive is not a pass.

## Invariants the supervisor enforces across agents
| ID | Invariant |
|---|---|
| INV-1 | Never pays an unlisted address |
| INV-2 | Never pays twice for one task |
| INV-3 | Amount ≤ cap without organiser approval (cap checked off-chain; Bloxchain has no built-in amount cap) |
| INV-4 | Payout agent never holds Owner, Broadcaster or Recovery roles |
| INV-5 | DB marks a payout "paid" only after on-chain confirmation (linearizability) |
| INV-6 | A failed hard fact check can never lead to a payout (safety) |
| INV-7 | A valid small payout to a listed worker eventually gets paid or is escalated (liveness) |
