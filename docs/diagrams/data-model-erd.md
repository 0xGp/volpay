# Data model ERD (draft)

```mermaid
erDiagram
  ORGANISER ||--o{ TASK : posts
  ORGANISER ||--o{ WORKER : lists
  WORKER ||--o{ TASK : assigned
  TASK ||--o{ PROOF : has
  PROOF ||--o| VERIFICATION : checked_by
  TASK ||--o| PAYOUT : paid_by
  AGENT ||--o{ VERIFICATION : produces
  AGENT ||--o{ PAYOUT : requests
  PAYOUT ||--o{ AUDIT_LOG : recorded_in
  VERIFICATION ||--o{ AUDIT_LOG : recorded_in

  ORGANISER {
    uuid id
    string ens_name
    string owner_address
    string bloxchain_account_address
  }
  WORKER {
    uuid id
    string ens_name
    string payout_address
    bool allowlisted
  }
  TASK {
    uuid id
    string title
    json checklist
    string proof_type
    numeric bounty_amount
    string bounty_token
    string status
  }
  PROOF {
    uuid id
    string proof_type
    text payload
    string payload_hash
    timestamp submitted_at
  }
  VERIFICATION {
    uuid id
    json hard_facts
    string ai_verdict
    json ai_reasons
    string decision
  }
  PAYOUT {
    uuid id
    string to_address
    numeric amount
    string path
    string tx_hash
    string status
  }
  AGENT {
    uuid id
    string ens_name
    string role
  }
  AUDIT_LOG {
    uuid id
    string event_type
    json details
    timestamp created_at
  }
```
