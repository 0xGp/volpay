# ADR 000: Product name

**Status:** Accepted (owner decision, 4 Dec 2026): **Volpay**

## History

An earlier proposed name was **Volunstipend** (volunteer/contributor + stipend), with alternatives TaskStipend and VolunPay. The owner chose **Volpay** instead.

## Decision

The product name is **Volpay**. Folder slug: `volpay`. ENS names (ENSv2 Sepolia for the demo):

- `volpay.eth` (parent, the organiser/event)
- `payout.volpay.eth` (payout agent)
- `amaka.volpay.eth`, `tunde.volpay.eth` (workers)

## Name clash check (4 Dec 2026)

| Finding | Result | Confidence |
|---|---|---|
| **Volante Technologies VolPay** (volantetech.com) | A well-known bank/FI payments platform (VolPay Hub and related products). This is a real name clash in the payments industry. | Confirmed from Volante's site |
| VOLPAY SOLUCOES E INTERMEDIACAO LTDA | A Brazilian company (São Paulo, activity started 10 Sep 2026) listed for business brokerage and IT support, not as a crypto product. | Search copies of the CNPJ record |
| VoltPay / Volapay | Different spellings: VoltPay is a wallet/card product; Volapay is a buy/sell site. Not the same name. | Search |
| ETHGlobal showcase | No project named Volpay found in search. | Full showcase list not crawled (ethglobal.com blocks fetches) — **UNVERIFIED** that none exists |

The owner accepted the name with this clash known. For a hackathon demo it is still usable; if the product continues after the event, a legal check is wise.

## Mainnet ENS: volpay.eth

Checked on-chain and via the ENS subgraph on 4 Dec 2026 (Africa/Lagos):

- The ENS v1 registry `owner(namehash("volpay.eth"))` is the contract `0xDa021A2C1C2F99574D861Ef8c6fA745851BEB7F6` (no ENS name, no verified source found on this check). Resolver is unset (zero address). ensideas reports no resolved address.
- The ENS subgraph has a **past registration**: label `volpay`, registrant `0x8b48b70409F7b7915B8787290cC9D145E4eC0015` (primary name `truthovertrust.eth`), registered 27 May 2022, 01:29 UTC, **expired 26 May 2024, 13:07 UTC**. The 90-day grace period ended 24 Aug 2024, 13:07 UTC.
- Whether the name is free to register on Mainnet **now** is **UNVERIFIED**: the registration is expired and past grace, but the registry still shows a non-zero owner contract, and a `available()` call did not return a clear result from the RPC used. Check in the ENS app (https://app.ens.domains/volpay.eth) before planning a Mainnet name.
- Mainnet is bonus only for the ENS prize. The demo uses **ENSv2 on Sepolia**. Sepolia availability of `volpay.eth` is **UNVERIFIED** — check in https://sepolia.app.ens.domains before registering.

## Consequences

- Use `volpay` in the repo, docs, and planned ENS subnames.
- Register `volpay.eth` on ENSv2 Sepolia after confirming it is free there.
