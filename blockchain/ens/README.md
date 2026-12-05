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

## Write a subname addr on Sepolia

Parent `volpay.eth` must already resolve. Set `ENS_OWNER_PRIVATE_KEY` to the Sepolia key that owns that name (roles on its Permissioned Resolver). Never commit the key.

```bash
# Defaults target address to whatever volpay.eth resolves to
npx --yes tsx scripts/set-ens-subname-addr.ts 0xgp.volpay.eth

# Or pass an explicit payout address
npx --yes tsx scripts/set-ens-subname-addr.ts 0xgp.volpay.eth 0xYourWorkerAddress
```

Verify: `npx --yes tsx lib/ens/ens.selftest.ts` or resolve via `/organiser/ens` / `/api/ens/resolve?name=0xgp.volpay.eth`.

