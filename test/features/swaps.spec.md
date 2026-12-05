# Test spec: swaps (Uniswap treasury fund)

Status: not started.

## Cases

1. Builds Sepolia swap calldata with recipient = Bloxchain account (not an arbitrary EOA).
2. Rejects / does not offer a path that pays a worker solely via Uniswap (payee still ENS + allowlist).
3. Audit log can record swap tx hash when fund succeeds.
