# lib/agents

Agent mode toggles and CLI activity helpers for the desk UI.

| File | Purpose |
|---|---|
| [`modes.ts`](modes.ts) | Organiser payout agent + Particle Guard toggles |
| [`cli-lines.ts`](cli-lines.ts) | Map desk notifications → agent CLI stream lines |
| [`cli-lines.selftest.ts`](cli-lines.selftest.ts) | CLI line builder unit self-test |

Proof-verifier / payout request logic lives under `agents/` and `lib/payouts`.
