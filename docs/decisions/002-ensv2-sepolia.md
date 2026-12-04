# ADR 002: ENSv2 on Sepolia for identity

**Status:** Proposed

## Context
ENS prize: "Your agents' names must be registered on Sepolia or Mainnet and resolve, with bonus points for Mainnet." ENS docs: ENSv2 runs on Sepolia; new registrations happen in ENSv2.

## Decision
- Register `volpay.eth` on **ENSv2 Sepolia**.
- Create subnames as **resolver records** on the parent's Permissioned Resolver: `payout.volpay.eth`, `amaka.volpay.eth`, `tunde.volpay.eth`. No subregistry or token needed.
- Address record of each worker subname = the worker's payout address.
- Agent text records (ENSIP-26) on `payout.`: `agent-context`, `agent-endpoint[web]`.

## Consequences
- The payout agent resolves the worker's ENS name to get the payout address. ENS is part of the payment path, not decoration.
- Mainnet is bonus only; skip for time.
