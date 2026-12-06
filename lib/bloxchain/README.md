# lib/bloxchain

Sepolia BasicAccount mint + helpers using `@bloxchain/sdk` + `@bloxchain/contracts` (official BasicFactory catalog).

## Deploy

```bash
# Owner key = funded Sepolia EOA (becomes account Owner). Never commit.
OWNER_PRIVATE_KEY=0x… npx --yes tsx scripts/deploy-bloxchain-account.ts
```

Script generates Broadcaster / Recovery / Agent signer keys into local `.env` if missing, mints via BasicFactory, writes `BLOXCHAIN_ACCOUNT_ADDRESS`.

After mint:

```bash
npx --yes tsx scripts/read-bloxchain-account.ts
```

Then grant the payout agent its role. The owner signs and the broadcaster submits. If the broadcaster has no Sepolia ETH, the script sends 0.015 ETH from the owner first. The role batch uses about 3.3M gas inside the account. The script sets that inner limit and a 14M outer cap, because a short inner call is recorded as a failed role change even when the outer transaction succeeds.

```bash
npx --yes tsx scripts/configure-bloxchain-payout.ts
```

That creates `AGENT_REQUESTER`, adds the agent signer, and lets it sign an ERC-20 transfer request. The broadcaster receives execute permission on that transfer. When `NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS` is set, the token is allowlisted in the same run.

## Live payout

After roles are granted and the treasury holds the payout token:

1. Credit the organiser fund at `/organiser/fund` (transfer USDC to the BasicAccount, then paste the tx hash).
2. List a bounty as that organiser (so `organiserEns` is stamped).
3. Assign a worker ENS that resolves on Sepolia.
4. Submit a passing proof. The rail calls `POST /api/tasks/:id/payout`.
5. `lib/bloxchain/submit-payout.ts` has the agent sign and the broadcaster submit. Success needs a Sepolia hash; the task becomes `paid`.
