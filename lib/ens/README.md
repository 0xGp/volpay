# lib/ens

Live Sepolia ENS resolve + org payee name generation.

| File | What |
|---|---|
| [config.ts](config.ts) | `SEPOLIA_RPC_URL`, Universal Resolver address |
| [resolve.ts](resolve.ts) | `resolveEnsName`, `generateAndResolvePayeeEns` via viem |
| [ens.selftest.ts](ens.selftest.ts) | Generation + optional live resolve |

Organiser flow: Connect GitHub → Connect wallet → **Link ENS** (`POST /api/identity/link`) stores exclusive `{githubLogin} ↔ ensName ↔ payoutAddress`.

```bash
npx --yes tsx lib/ens/ens.selftest.ts
```
