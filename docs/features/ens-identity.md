# Feature: ens-identity

ENSv2 on Sepolia: parent `volpay.eth`, worker subnames (`amaka.`, `tunde.`) and payout agent (`payout.`) as **resolver records**. Worker `addr` is the payout address; agent gets ENSIP-26 `agent-context` + `agent-endpoint[web]`. Payout path resolves the worker ENS at pay time (not hard-coded).

- Scope: see [../SCOPE.md](../SCOPE.md), [ADR 002](../decisions/002-ensv2-sepolia.md)
- Research (what we use ENSv2 for): [../research/04-identity-ens/README.md](../research/04-identity-ens/README.md)
- Module: `lib/workers` (ENS identity) — see [../reference/module-map.md](../reference/module-map.md)
- Tests: test/features/
- Status: not started
