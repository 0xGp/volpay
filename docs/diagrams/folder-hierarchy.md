# Folder hierarchy

```mermaid
flowchart TB
  ROOT[volpay/]
  ROOT --> FILES["AGENTS.md  README.md  compose.yaml  .env.example  FEEDBACK.md"]
  ROOT --> APP[app/]
  ROOT --> LIB[lib/]
  ROOT --> DB[db/]
  ROOT --> BC[blockchain/]
  ROOT --> AGT[agents/]
  ROOT --> MORE["test/  deploy/  scripts/"]
  ROOT --> DOCS[docs/]

  APP --> APPS["(organiser)/   (worker)/   api/"]
  LIB --> LIBS["tasks  proofs  verification  payouts  swaps  workers  organisers  agents  audit-log  health  observability"]
  DB --> DBS["schema.md   migrations/"]
  BC --> BCS["ens/   particlecs-bloxchain/   contracts/   deployments/"]
  AGT --> AGTS["supervisor   organiser   proof-verifier   payout"]
  DOCS --> DOC1["SCOPE  NEEDS  architecture  research  diagrams  ui"]
  DOCS --> DOC2["decisions  questions  features  operations  prompts  reference  workflow"]
```
