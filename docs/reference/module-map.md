# Module map

| Domain | lib/ | app/ routes | Blockchain | Agents |
|---|---|---|---|---|
| Tasks | lib/tasks | app/(organiser) | | organiser-agent |
| Proofs | lib/proofs | app/(worker) | | |
| GitHub (hard facts / search) | lib/github | app/api/github | | |
| Verification | lib/verification | app/(organiser) proof review | | proof-verifier-agent |
| Payouts | lib/payouts | app/(organiser) payouts; app/api | blockchain/particlecs-bloxchain | payout-agent |
| Swaps (Uniswap fund) | lib/swaps | app/(organiser) fund treasury | Uniswap router on Sepolia + Bloxchain allowlist | |
| Workers / identity | lib/workers | ENS lookup | blockchain/ens | |
| Organisers | lib/organisers | app/(organiser) | | |
| Audit log | lib/audit-log | app/(organiser) audit log | | supervisor-agent (build) |
| Health / observability | lib/health, lib/observability | app/api | | |
