# Payout sequence

```mermaid
sequenceDiagram
  autonumber
  actor Org as Organiser (Owner)
  participant App as Next.js app
  actor W as Worker (amaka.volpay.eth)
  participant PV as Proof-verifier agent
  participant PAY as Payout agent (AGENT_REQUESTER)
  participant ENS as ENSv2 (Sepolia)
  participant REL as Relay (Broadcaster)
  participant ACC as Bloxchain account (Sepolia)

  Org->>App: post task (checklist, bounty, proof type, worker ENS; GitHub repo/issue if bounty)
  W->>App: submit proof (check-in code or signed GitHub proof receipt)
  App->>App: hard fact checks
  App->>PV: proof + checklist + facts
  PV-->>App: PASS / FAIL / UNSURE + reasons
  alt auto-pay (small, hard proof, PASS)
    App->>PAY: request payout
  else needs review
    App->>Org: review
    Org-->>App: approve
    App->>PAY: request payout
  end
  PAY->>ENS: resolve worker name
  ENS-->>PAY: payout address
  PAY->>PAY: sign payout request off-chain
  PAY->>REL: signed request
  REL->>ACC: submit signed request, pay gas
  ACC->>ACC: check role + allowlist + review rule
  alt listed worker
    ACC-->>W: paid
  else unknown payee
    ACC-->>REL: revert (blocked)
  end
  ACC-->>App: tx result -> audit log (DB marks paid only after confirmation)
```
