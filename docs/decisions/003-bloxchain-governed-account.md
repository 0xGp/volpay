# ADR 003: Bloxchain (ParticleCS) governed account as treasury

**Status:** Proposed

## Context
ParticleCS prize: build with latest `@bloxchain/contracts` and `@bloxchain/sdk` and official deployment addresses; deploy at least one governed Account; demo shows an allowed and a rejected action enforced on-chain.

## Decision
- Use one **BasicAccount** on Sepolia (Sepolia is officially supported) as the event/DAO treasury.
- Roles: Owner = organiser; Broadcaster = relay; Recovery = backup; custom **AGENT_REQUESTER** = payout agent (Request step only).
- Allowlist: worker payout addresses; plus Uniswap router / spend targets for treasury fund swaps ([ADR 009](009-uniswap-treasury-fund.md)). Empty payee list = no worker payouts allowed.
- Small routine payouts: **One signature** path. Big/unusual: review-before-settle path approved by organiser.
- No custom account extension for MVP ("Extending an Account contract is optional and not required to win").

## Consequences
- Even a wrong AI verdict cannot pay an unlisted address.
- No built-in daily/amount cap in Bloxchain docs; amount thresholds are checked off-chain (backend) or by organiser review.
