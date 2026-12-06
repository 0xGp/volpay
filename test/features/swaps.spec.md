# Test spec: swaps (Uniswap treasury fund)

Status: **dropped** from demo target (owner 6 Dec 2026; ADR 009 superseded). Partner prizes = ENS + ParticleCS. Treasury fund = direct deposit.

Historical cases (optional code only; not gate):

1. Builds Sepolia swap calldata with recipient = Bloxchain account (not an arbitrary EOA).
2. Rejects / does not offer a path that pays a worker solely via Uniswap (payee still ENS + allowlist).
3. Audit log can record swap tx hash when fund succeeds.
