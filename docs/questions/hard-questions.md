# Hard questions

## How do we know the AI's approval is right?
Three layers (ADR 004): hard facts by code, AI checklist with reasons and UNSURE, on-chain money rules. Worst case: small payout to a listed worker, visible in the log.

## Can the agent drain the treasury?
No, if roles are set right: the agent is AGENT_REQUESTER only, payees are allowlisted, big payouts need organiser. The contract rejects anything else.

## What if the worker's ENS name changes address?
Resolve at payout time and record the resolved address in the audit log. Open: should a recent address change trigger organiser review?

## What if a check-in code is shared?
Code is bound to task + worker + time window and can be used once (backend uniqueness). Signed by the desk lead.
