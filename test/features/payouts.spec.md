# Test spec: payouts

No double pay; unlisted payee blocked; big bounty needs organiser. Payee = ENSv2 only.

| ID | Given | When | Then |
|---|---|---|---|
| PAYOUTS-1 | Worker has allowed + waiting rows for `tunde.volpay.eth` | Opens `/worker/payouts` | Table shows only their ENSv2 rows with GitHub profile label |
| PAYOUTS-2 | Organiser views treasury payouts | Opens `/organiser/payouts` | Allowed / waiting / blocked chips + ENSv2 payee column |
| PAYOUTS-3 | Blocked payout to unlisted address | Row is rendered | Badge blocked + reason; not attributed to a listed worker ENS |

Self-test coverage: `getPayoutsForWorker` in `lib/mock/worker-flow.selftest.ts`
