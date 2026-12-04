# Agent supervision

The supervisor agent watches every agent's **build tasks** and **verification**.

```mermaid
flowchart TB
  OWN["Owner: Godspower"]
  SCOPE["docs/SCOPE.md"]
  SUP["Supervisor agent"]
  ORG["Organiser agent"]
  PV["Proof-verifier agent"]
  PAY["Payout agent"]
  REJ["Out-of-scope idea: docs/questions/open-questions.md"]

  OWN -- "approves scope changes" --> SCOPE
  SCOPE -- "scope rules" --> SUP
  SUP --> ORG
  SUP --> PV
  SUP --> PAY
  ORG -.-> SUP
  PV -.-> SUP
  PAY -.-> SUP
  SUP -- "VERIFIED / NOT VERIFIED / INCONCLUSIVE" --> OWN
  SUP -. "reject out-of-scope" .-> REJ

  subgraph RT["Runtime product flow"]
    direction LR
    R1["Organiser agent: drafts tasks, flags unusual payouts"] --> R2["Proof-verifier agent: checklist verdict"] --> R3["Payout agent: signs payout request"]
  end
```

Solid arrows from the supervisor = assigns a task only if it is in scope. Dotted arrows back to the supervisor = the agent returns its output, tests and docs for review.
