# blockchain/ens

## Planned names (ENSv2 Sepolia)
| Name | Points to | Records |
|---|---|---|
| volpay.eth | Organiser | Parent name |
| payout.volpay.eth | Payout agent | agent-context, agent-endpoint[web] (ENSIP-26) |
| amaka.volpay.eth | Worker A payout address | optional task/reputation record (roadmap) |
| tunde.volpay.eth | Worker B payout address | |

## How
- Subnames as **resolver records** on the parent's Permissioned Resolver (docs.ens.domains/ensv2/subnames).
- Registration fee on Sepolia paid in MockUSDC (anyone can mint).
- Docs: https://docs.ens.domains/ensv2/overview

