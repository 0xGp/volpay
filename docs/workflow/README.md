# workflow/

How every agent (build or runtime) works, step by step.

**reframe → plan → build → verify → PR into `dev` → continual learning**

Interface work uses a `ui/` branch. Every change updates the docs. Finished branches merge into `dev`. `main` is production and is not the daily target.

| Step | File | Reference |
|---|---|---|
| 1. Reframe: name the real problem, check scope and end goal | [01-reframe.md](01-reframe.md) | pstack reframe skill |
| 2. Plan: definition of done, units, riskiest first | [02-plan.md](02-plan.md) | pstack figure-it-out |
| 3. Build: smallest change, doc comments, docs updated | [03-build.md](03-build.md) | AGENTS.md rules |
| 4. Verify: tests, invariants, Sepolia live check | [04-verify.md](04-verify.md) | formal-verification terms (poteto's 12 words) |
| 5. PR review canvas | [05-pr-review.md](05-pr-review.md) | pr-review-canvas skill; [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| 6. Continual learning: update AGENTS.md | [06-continual-learning.md](06-continual-learning.md) | continual-learning plugin |
| When blocked | [when-blocked.md](when-blocked.md) | pstack figure-it-out |

```mermaid
flowchart LR
  R[1 Reframe] --> P[2 Plan]
  P --> B[3 Build]
  B --> V[4 Verify]
  V -->|NOT VERIFIED| B
  V -->|VERIFIED| PR[5 PR review canvas]
  PR --> CL[6 Continual learning]
  B -.->|blocked| FB[figure-it-out]
  FB --> P
  S[Supervisor agent] -.->|scope + done gate| V
  S -.->|scope lock| R
```
