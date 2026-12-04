# 4. Verify

## Rules
- Run tests and record the **number of tests run**. "All passed" with 0 tests is vacuously true.
- Check invariants in each agent's VERIFICATION.md.
- **Test on prod = Sepolia live demo:** allowed payout tx and blocked payout tx on the Sepolia explorer; ENS names resolve live.
- Verdict: VERIFIED / NOT VERIFIED / INCONCLUSIVE. Inconclusive is not a pass.

## Formal-verification terms we use
From the X post "12 words that change how you build software" (https://x.com/vineerpasam/status/2128435023389081741, list by @poteto). The terms closest to formal verification:

| Term | Wording in the post | How we use it |
|---|---|---|
| **Liveness** | "Safety means nothing bad ever happens. Liveness means something good eventually happens." | Safety: never pays unlisted address. Liveness: a valid small payout eventually gets paid (no stuck payouts). |
| **Deadlock freedom** | "if waiting can form a circle, one day it will. Add a rule that breaks it." | Organiser review, agent request and relay submit must not wait on each other forever; add timeouts. |
| **Linearizability** | "once something is confirmed, the whole system agrees it happened." | DB says "paid" only after the tx is confirmed on-chain. |
| **Vacuously true** | "'all passed' means nothing until you know how many there were." | Reports must include counts: tests run, payouts checked. |
| Graceful degradation | "when something fails, fail a little, not completely." | If the AI service is down, route to organiser review, don't crash. |

The other words in the post are UX ideas (coyote time, hitstop, impact frame, perceived latency, optimistic UI, progressive disclosure, information scent); see [../ui/README.md](../ui/README.md).
