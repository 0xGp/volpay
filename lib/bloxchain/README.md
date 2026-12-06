# lib/bloxchain

Sepolia BasicAccount mint + helpers using `@bloxchain/sdk` + `@bloxchain/contracts` (official BasicFactory catalog).

## Deploy

```bash
# Owner key = funded Sepolia EOA (becomes account Owner). Never commit.
OWNER_PRIVATE_KEY=0x… npx --yes tsx scripts/deploy-bloxchain-account.ts
```

Script generates Broadcaster / Recovery / Agent signer keys into local `.env` if missing, mints via BasicFactory, writes `BLOXCHAIN_ACCOUNT_ADDRESS`.

After mint: configure AGENT_REQUESTER + payee allowlist (Platform or SDK) — see [research 08](../../docs/research/08-uniswap-bloxchain-treasury/README.md) Bloxchain section and [agent spend safety](../../docs/research/03-agent-spend-safety/README.md).

## ENS smoke subnames

```bash
ENS_OWNER_PRIVATE_KEY=0x… npx --yes tsx scripts/resolve-smoke-subnames.ts
```
