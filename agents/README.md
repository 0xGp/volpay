# agents/

One folder per agent. Each has:

| File | What |
|---|---|
| ROLE.md | Job, inputs, outputs, allowed tools, what it must never do |
| TASKS.md | Task list with status |
| VERIFICATION.md | How its work is verified, including invariants |
| tests/ | Test-spec markdown (plans, no implementation) |

| Agent | Kind | Job |
|---|---|---|
| [supervisor-agent/](supervisor-agent/ROLE.md) | Build-time reviewer | Watches every agent's build tasks and verification; scope lock; definition of done |
| [organiser-agent/](organiser-agent/ROLE.md) | Runtime (assist) | Helps organiser draft tasks and checklists; flags unusual payouts |
| [proof-verifier-agent/](proof-verifier-agent/ROLE.md) | Runtime | Checks proof against checklist: PASS / FAIL / UNSURE |
| [payout-agent/](payout-agent/ROLE.md) | Runtime | Signs payout requests from the Bloxchain account |
