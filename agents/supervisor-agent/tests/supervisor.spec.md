# Test spec: supervisor gates

| ID | Given | When | Then |
|---|---|---|---|
| SUP-1 | A task not in SCOPE.md | Supervisor reviews | REJECTED as out of scope; logged in open questions |
| SUP-2 | A task with code but no tests | Supervisor reviews | NOT VERIFIED |
| SUP-3 | Test run reports "passed" with 0 tests | Supervisor reviews | NOT VERIFIED (vacuously true) |
| SUP-4 | Payout task without Sepolia tx link | Supervisor reviews | NOT VERIFIED |
| SUP-5 | All done criteria met with evidence | Supervisor reviews | VERIFIED |
