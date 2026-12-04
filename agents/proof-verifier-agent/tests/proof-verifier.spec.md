# Test spec: proof verifier

| ID | Given | When | Then |
|---|---|---|---|
| PV-1 | Valid signed check-in code, all checklist items met | Verify | overall = PASS |
| PV-2 | Check-in code with bad signature | Verify | overall = FAIL |
| PV-3 | Reused check-in code | Verify | overall = FAIL |
| PV-4 | Photo proof, unclear | Verify | overall = UNSURE → organiser review |
| PV-5 | Task already paid | Verify | overall = FAIL |
