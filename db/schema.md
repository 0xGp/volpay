# Database schema (draft, PostgreSQL)

| Table | Key columns |
|---|---|
| organisers | id, ens_name, owner_address, bloxchain_account_address |
| workers | id, ens_name, payout_address, allowlisted |
| tasks | id, organiser_id, worker_id, title, checklist (json), proof_type, bounty_amount, bounty_token, status |
| proofs | id, task_id, proof_type, payload, payload_hash (unique per task), submitted_at |
| verifications | id, proof_id, hard_facts (json), ai_verdict, ai_reasons (json), decision |
| payouts | id, task_id (unique), worker_ens, amount_usd, merge_commit_sha, badge (allowed / blocked / waiting), reason, tx_hash, created_at |
| agents | id, ens_name, role |
| audit_log | id, event_type, details (json), created_at |
| desk_notifications | id, audience (organiser\|worker), kind, title, body, task_id, read, created_at |

Rules: `payouts.task_id` unique → no double pay. `payouts.status = paid` only after confirmed tx.

