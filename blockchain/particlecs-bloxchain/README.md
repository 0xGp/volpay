# blockchain/particlecs-bloxchain

## Planned setup (Sepolia)

| Item | Value |
|---|---|
| Account | BasicAccount from official BasicFactory |
| Owner | Organiser wallet (`OWNER_PRIVATE_KEY`) |
| Broadcaster | Relay wallet |
| Recovery | Backup address |
| Custom role | AGENT_REQUESTER = payout agent (Request step only) |
| Allowlist | Worker payout addresses (ENS-resolved) |
| Paths | One signature for small payouts; review-before-settle for big |

## Deploy from this repo

```bash
# Fund Owner with Sepolia ETH first. Never commit keys.
OWNER_PRIVATE_KEY=0x… npx --yes tsx scripts/deploy-bloxchain-account.ts
```

Uses `@bloxchain/sdk` + `@bloxchain/contracts` catalog (`createx-v1.1.0`). Writes `BLOXCHAIN_ACCOUNT_ADDRESS` to local `.env`.

```bash
npx --yes tsx scripts/read-bloxchain-account.ts
```

```bash
npx --yes tsx scripts/configure-bloxchain-payout.ts
```

The owner signs `AGENT_REQUESTER` for the agent signer. The broadcaster submits. A payout token in env is allowlisted when it is set. Then open `https://bloxchain.app/workspace/11155111/<account>`.

## Links

- Docs: https://docs.bloxchain.app/developers
- Deployment: https://docs.bloxchain.app/developers/deployment
- Agent flow: https://docs.bloxchain.app/guides/agent-assisted-requests
- Research: [docs/research/08-uniswap-bloxchain-treasury](../../docs/research/08-uniswap-bloxchain-treasury/README.md) (Bloxchain section; Uniswap prize dropped)
- Spend levels: [docs/research/03-agent-spend-safety](../../docs/research/03-agent-spend-safety/README.md)
