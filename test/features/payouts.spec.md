# Test spec: payouts

No double pay; unlisted payee blocked; big bounty needs organiser. Payee = ENSv2 only.

| ID | Given | When | Then |
|---|---|---|---|
| PAYOUTS-1 | Worker has allowed + waiting rows for `tunde-dev.volpay.eth` | Opens `/worker/payouts` | Table shows only their ENSv2 rows with GitHub profile label |
| PAYOUTS-2 | Organiser views treasury payouts | Opens `/organiser/payouts` | Allowed / waiting / blocked chips + ENSv2 payee column |
| PAYOUTS-4 | Organiser is on Wallet (`/organiser/fund`) | They look under the last swap | **View payouts (allow / block)** is a button that goes to `/organiser/payouts` |
| PAYOUTS-3 | Blocked payout to unlisted address | Row is rendered | Badge blocked + reason; not attributed to a listed worker ENS |
| PAYOUTS-5 | Agent has requested a bounty for a merge SHA | Organiser opens `/organiser/payouts` | Live row shows waiting, the ENSv2 payee, and the full merge commit hash |

Self-test coverage: `getPayoutsForWorker` in `lib/mock/worker-flow.selftest.ts`
