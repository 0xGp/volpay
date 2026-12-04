# 03: Agent spend safety

## Problem
Giving an AI agent the treasury key is risky: one bad decision or stolen key can drain it.

## What we know (Bloxchain docs)
- Governed account with protected roles: Owner, Broadcaster (1–3, submits signed txs, pays gas, cannot approve), Recovery. Custom roles added by owner.
- Allowlists: allowed recipients, allowed payees, allowed contracts (with functions). Empty list = nothing allowed; no wildcard.
- Execution paths: Delayed release (time lock 1–90 days), Signed approval, One signature.
- Agent pattern: agent signs a request off-chain; a person or broadcaster submits. Agent gets a requester-only custom role; never Owner, Broadcaster, Recovery.
- No built-in daily or per-payment amount cap found in docs.

## What it means for the build
- Payout agent = AGENT_REQUESTER only.
- Workers = allowlisted payees.
- Big payouts = review-before-settle (a named ParticleCS direction).
