# System flow

```mermaid
flowchart TD
  O[Organiser / DAO - Owner] -->|posts task + checklist + bounty + proof type| T[Task board - Next.js]
  O -->|fund treasury| U[Uniswap Sepolia swap into payout token]
  U --> B[Bloxchain governed account - Sepolia]
  W[Worker - amaka.volpay.eth] -->|submits proof| P{Proof type}
  P -->|signed_check_in| C[EIP-712 check-in code]
  P -->|github_security_pr| G[Signed GitHub proof receipt]
  T --> P
  C --> F[Hard fact checks]
  G --> F
  F --> A[AI proof-verifier agent]
  A --> D{Auto-pay or organiser?}
  D -->|small + hard proof + AI pass| PA[Payout agent signs request]
  D -->|big / unsure / photo| O
  O -.->|approve| PA
  PA --> R[Relay - Broadcaster]
  R --> B
  B -->|listed worker| PAID[Paid to address of worker ENS name]
  B -->|unknown payee| REJ[Rejected on-chain]
  E[ENSv2 names - Sepolia] -.->|resolve worker name to address| PA
  B --> L[Audit log]
  A --> L
  U --> L
```
