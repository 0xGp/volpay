# lib/payouts

Payout agent request: recorded PR or signed receipt → decision → Postgres `payouts` row.

| File | What |
|---|---|
| [decide.ts](decide.ts) | Pure decision. Queue, block, or refuse. Never marks paid. Spends only the listing organiser's available dollars. |
| [funds.ts](funds.ts) | Deposit and reserved totals for one organiser. |
| [verify-deposit.ts](verify-deposit.ts) | A transfer counts only when it comes from that organiser's linked wallet. |
| [payouts.ts](payouts.ts) | Load and request against Postgres. No invented tx hash. Closed or deleted PRs are not paid. |
| [payouts.selftest.ts](payouts.selftest.ts) | Decision checks, no database. |

A queued request stays `waiting` until a confirmed Bloxchain tx exists. Chain submit is not wired in this module.

```bash
npx --yes tsx lib/payouts/payouts.selftest.ts
```
