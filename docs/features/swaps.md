# Feature: swaps (Uniswap treasury fund)

Convert ETH or token A → payout ERC-20 **into** the Bloxchain governed account via Uniswap on Sepolia. Does not choose the worker payee.

**Preferred MVP path (research 08):** organiser EOA signs Uniswap swap (Trading API or SwapRouter02); **output recipient = BasicAccount**. Optional later: treasury-originated swap with router allowlisted on the account (higher risk — guard is target+selector only).

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 009](../decisions/009-uniswap-treasury-fund.md)
- Research: [../research/08-uniswap-bloxchain-treasury/README.md](../research/08-uniswap-bloxchain-treasury/README.md)
- Module: `lib/swaps` (see [../reference/module-map.md](../reference/module-map.md))
- Bloxchain: payee allowlist for payouts; router allowlist only if treasury-originated swap
- Tests: `test/features/swaps.spec.md`
- Status: not started (research locked)
