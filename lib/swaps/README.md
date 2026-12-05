# lib/swaps

Uniswap treasury fund: build Sepolia swap calldata (ETH/token A → payout ERC-20) destined for the Bloxchain account. Does not choose worker payees.

Preferred: Trading API quote/swap or SwapRouter02 `exactInputSingle` with `recipient = BasicAccount` (organiser signs). See [docs/research/08-uniswap-bloxchain-treasury](../../docs/research/08-uniswap-bloxchain-treasury/README.md).

See [docs/features/swaps.md](../../docs/features/swaps.md), [ADR 009](../../docs/decisions/009-uniswap-treasury-fund.md).
