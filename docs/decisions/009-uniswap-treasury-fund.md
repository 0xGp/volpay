# ADR 009: Uniswap as treasury fund rail (not payout brain)

**Status:** Accepted (owner decision, 4 Mar 2026)

## Context

Owner must submit **three** partner prizes: ENS, ParticleCS, and Uniswap. Uniswap was previously out of SCOPE. Integrating Uniswap must not weaken ENS identity or Bloxchain allow/block demos.

Uniswap prize (“Build with Uniswap”): integrate any part of the Uniswap stack; public repo; root `FEEDBACK.md`; submit [Uniswap Developer Feedback Form](https://developers.uniswap.org/hackathon-feedback) with link to that file; README must point to integration code lines.

## Decision

- Use Uniswap (**Sepolia**, v3 or v4 router/SDK — whichever is simplest with official deployments) only to **convert / fund** the Bloxchain treasury into the payout token.
- **Payout path unchanged:** resolve worker ENS → Bloxchain pays listed address (or reverts unlisted). Uniswap never replaces the payee allowlist.
- Bloxchain **allowlists** the Uniswap router (and needed spend/approve targets) as an allowed contract so the governed account can execute the fund swap under on-chain rules (ParticleCS “composable stacks … DeFi … payment rails”).
- Demo story: swap (Uniswap) → then allowed payout + blocked payout (Bloxchain) → ENS name on the paid worker.
- If time runs out: keep calldata/SDK integration in repo + README pointers; organisers may also deposit manually — but do **not** drop ENS resolve or allow/block. See SCOPE cut list.

## Consequences

- Third partner prize is Uniswap without forking the product into a DEX app.
- Need Uniswap section in `FEEDBACK.md` + form submission (separate from Bloxchain form).
- New modules: `lib/swaps` (or under `lib/payouts` treasury fund), optional organiser “Fund treasury” UI.
- Does not add Hedera or Tachi.
