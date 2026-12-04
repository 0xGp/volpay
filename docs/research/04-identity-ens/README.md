# 04: Identity with ENS (ENSv2)

## Problem

Workers and the payout agent need names others can find, verify, and pay. The ENS prize requires it to be obvious that ENS improves agent identity or discoverability — not a cosmetic add-on. Names must resolve on Sepolia or Mainnet; the demo must not hard-code addresses.

Related: [ADR 002](../../decisions/002-ensv2-sepolia.md), [SCOPE](../../SCOPE.md), [prize requirements](../prize-requirements/README.md), [feature: ens-identity](../../features/ens-identity.md).

## What we know (ENSv2)

Sources: [ENSv2 Overview](https://docs.ens.domains/ensv2/overview/), [Permissioned Resolver](https://docs.ens.domains/ensv2/permissioned-resolver/), [Issuing Subnames](https://docs.ens.domains/ensv2/subnames/), [For App Developers](https://docs.ens.domains/ensv2/tutorial-app-developers/), [ENSIP-26](https://docs.ens.domains/ensip/26/).

| ENSv2 capability | Plain meaning |
|---|---|
| Hierarchical registries | Names are a chain of registry entries; owners can attach a subregistry |
| Permissioned Registry | Each registered name is an ERC-1155 token with owner, resolver, expiry, roles |
| Permissioned Resolver (per account) | Each account gets its own resolver proxy; records are shareable bundles; fine-grained write roles |
| Subnames as **resolver records** | Parent keeps one resolver; write records for full names like `amaka.volpay.eth` — no subname token |
| Subnames as **owned tokens** | Deploy a UserRegistry when each subname needs its own owner (heavier) |
| Universal Resolver | Same resolution path on Sepolia/Mainnet for apps; Sepolia = ENSv2 test deployment |
| Shorter grace period | 28 days (was 90 in ENSv1) |

### AI-agent records (ENSIP-26, draft)

| Record key | Purpose |
|---|---|
| `agent-context` | Entry point: describes the agent (text / Markdown / JSON / YAML) |
| `agent-endpoint[mcp]` | MCP tools/resources URL |
| `agent-endpoint[a2a]` | Agent-to-agent protocol URL |
| `agent-endpoint[web]` | Human / web URL |

Optional later (not MVP): ENSIP-28 signed consent lists; ENSIP-31 payment preferences.

### Testnet registration

- New registrations for this hackathon target **ENSv2 on Sepolia**.
- Sepolia registration fee is paid in **MockUSDC** (anyone can mint) — see [NEEDS](../../NEEDS.md).
- Sepolia availability of `volpay.eth` is **UNVERIFIED** until checked in https://sepolia.app.ens.domains.

## What Volpay uses ENSv2 for (MVP)

Decision locked in [ADR 002](../../decisions/002-ensv2-sepolia.md). Owner scope choice **A**: assigned worker ENS at task create (not a hire marketplace).

| Name | Role in the product | Records we set |
|---|---|---|
| `volpay.eth` | Parent / event–DAO identity | Resolver = parent's Permissioned Resolver |
| `payout.volpay.eth` | Payout agent identity + discoverability | `agent-context`, `agent-endpoint[web]` (ENSIP-26); optional addr if useful |
| `amaka.volpay.eth` | Worker A | `addr` = worker payout address |
| `tunde.volpay.eth` | Worker B | `addr` = worker payout address |

### How ENS sits in the money path

1. Organiser creates a task with a **worker ENS name** (not a raw address as the primary identity).
2. Worker submits proof under that assignment.
3. After verification, the payout agent **resolves the worker ENS → address** and requests payment to that address.
4. Bloxchain allowlist must include that resolved address; unlisted payees revert on-chain (demo: one allowed, one blocked).

ENS is therefore part of **identity + payout routing**, not decoration. The UI ENS lookup screen shows name → address + agent text records for judges.

### Subname strategy we chose

- Subnames as **resolver records** on the parent's Permissioned Resolver.
- No UserRegistry / per-subname tokens for the demo (fastest path that still resolves).

## Out of MVP for ENS (do not build now)

From [SCOPE](../../SCOPE.md) and parking lot:

- Mainnet ENS (bonus only).
- ENSIP-28 / ENSIP-31.
- Reputation or task text records on worker names.
- Full MCP/A2A agent endpoints (MVP uses `agent-endpoint[web]` only unless time allows).
- Using ENS as a job-board / hire marketplace profile browser.

## What it means for the build

| Build item | Where |
|---|---|
| Register parent + three subnames on Sepolia | `blockchain/ens`, [NEEDS](../../NEEDS.md) |
| Resolve worker name → address at payout time; log resolved address | `lib/workers`, `lib/payouts`, audit log |
| Set ENSIP-26 records on `payout.` | `blockchain/ens` |
| ENS lookup UI (no hard-coded demo addresses) | `app/(organiser)` / shared lookup |
| Live demo must resolve live names | Deploy + Sepolia |

## UNVERIFIED

- Whether `volpay.eth` is free on ENSv2 Sepolia today.
- Exact MockUSDC / registrar addresses at demo time (confirm against current ENS Deployments table before registering).
