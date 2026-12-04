# Payout agent: VERIFICATION

## Invariants
| ID | Invariant | Property type | Enforced by |
|---|---|---|---|
| PAY-INV-1 | Never pays an unlisted address | Safety | Bloxchain allowlist (on-chain) + backend check |
| PAY-INV-2 | Never pays twice for one task | Safety | Backend uniqueness on task_id for payouts; checked before signing |
| PAY-INV-3 | Amount ≤ cap without organiser approval | Safety | Backend rule (Bloxchain has no built-in amount cap); big → organiser |
| PAY-INV-4 | Payout only after verification PASS (auto) or organiser approval | Safety | Backend state machine |
| PAY-INV-5 | Payout address = address resolved from worker ENS name at payout time | Safety | Resolve + record in audit log |
| PAY-INV-6 | A valid small payout eventually settles or escalates | Liveness | Relay retries / organiser fallback |

## How verified
- Unit/spec tests (tests/)
- Sepolia: one allowed tx (success) and one blocked tx (reverted) with explorer links
