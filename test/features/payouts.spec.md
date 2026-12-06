# Test spec: payouts

No double pay; unlisted payee blocked; big bounty needs organiser. Payee = ENSv2 only.

| ID | Given | When | Then |
|---|---|---|---|
| PAYOUTS-1 | Worker has allowed + waiting rows for `tunde-dev.volpay.eth` | Opens `/worker/payouts` | Table shows only their ENSv2 rows with GitHub profile label |
| PAYOUTS-2 | Organiser views treasury payouts | Opens `/organiser/payouts` | Allowed / waiting / blocked chips + ENSv2 payee column |
| PAYOUTS-4 | Organiser is on Wallet (`/organiser/fund`) | They look under the last swap | **View payouts (allow / block)** is a button that goes to `/organiser/payouts` |
| PAYOUTS-3 | Blocked payout to unlisted address | Row is rendered | Badge blocked + reason; not attributed to a listed worker ENS |
| PAYOUTS-5 | Agent has requested a bounty for a merge SHA | Organiser opens `/organiser/payouts` | Live row shows waiting, the ENSv2 payee, and the full merge commit hash |
| PAYOUTS-9 | Payout row has a Sepolia `txHash` | Organiser or worker opens payouts, proof desk, notifications, CLI, or a toast with that hash | Hash is an underlined link to `sepolia.etherscan.io/tx/<hash>` |
| PAYOUTS-10 | ENS payee holds USDC; linked Connect wallet differs | Worker opens desk / `/worker/payouts` | USDC chip shows ENS payee balance; mismatch warning when addresses differ |
| PAYOUTS-11 | Ada and Bola each paid the same worker from their own ENS funds | Worker opens `/worker/payouts` | Two rows; **From** shows each organiser ENS; USDC chip is still the one payee address |
| PAYOUTS-12 | Organiser Ada is connected | Opens `/organiser/payouts` | Only Ada-funded payouts; Bola’s rows are not listed |

| PAYOUTS-6 | Proof facts pass, checklist is pass, payee is ENS, PR is merged, no payout row | Organiser opens `/organiser/proofs/[id]` | The rail pulses, then requests once. Success is shown only with an allowed badge and a tx hash. Worker `/worker/tasks/[id]` shows the same steps and does not request |
| PAYOUTS-7 | Organiser Ada deposited $10. Organiser Bola deposited $50. Ada's bounty is $11 | The payout agent considers Ada's bounty | The request is refused. Bola's $50 is not used. Ada's $10 bounty is requested only from Ada |
| PAYOUTS-8 | Chain keys and token are set, worker ENS resolves, organiser fund covers, proof passed | `POST /api/tasks/:id/payout` | Agent signs; broadcaster submits; badge becomes allowed with a Sepolia hash and the task is paid. No hash is invented on failure |

Self-test coverage: `getPayoutsForWorker` in `lib/mock/worker-flow.selftest.ts`. Step outcomes: `npx --yes tsx lib/payouts/rail.selftest.ts`. Relay helpers: `npx --yes tsx lib/bloxchain/submit-payout.selftest.ts`
