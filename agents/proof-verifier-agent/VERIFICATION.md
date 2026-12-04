# Proof-verifier agent: VERIFICATION

## Invariants
| ID | Invariant | Property type |
|---|---|---|
| PV-INV-1 | If any hard fact failed, overall verdict ≠ PASS | Safety |
| PV-INV-2 | Every checklist item has a verdict and a reason | Safety |
| PV-INV-3 | UNSURE never leads to auto-pay | Safety |
| PV-INV-4 | Same proof cannot verify two tasks | Safety |

## How verified
- Test specs in tests/
- Log proof hash + facts + verdict together in audit log
