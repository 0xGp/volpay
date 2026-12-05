# lib/payouts

Payout agent request: recorded PR or signed receipt → decision → Postgres `payouts` row.

| File | What |
|---|---|
| [decide.ts](decide.ts) | Pure decision. Queue, block, or refuse. Never marks paid. |
| [payouts.ts](payouts.ts) | Load, request, and reject against Postgres. No invented tx hash. |
| [payouts.selftest.ts](payouts.selftest.ts) | Decision checks, no database. |

A queued request stays `waiting` until a confirmed Bloxchain tx exists. Chain submit is not wired in this module.

```bash
npx --yes tsx lib/payouts/payouts.selftest.ts
```
