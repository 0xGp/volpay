# 08: Uniswap + Bloxchain treasury (fund rail + governed pay)

## Problem

Volpay must strengthen **two** partner prizes without breaking money rules:

1. **Uniswap** — integrate the stack for a real Sepolia fund/convert into the payout token ([ADR 009](../../decisions/009-uniswap-treasury-fund.md)).
2. **ParticleCS / Bloxchain** — governed BasicAccount shows **allowed** + **blocked** payouts on-chain ([ADR 003](../../decisions/003-bloxchain-governed-account.md)).

Uniswap must **never** choose the worker or bypass the payee allowlist. The payout agent must **never** hold Owner / Broadcaster / Recovery.

Related: [features/swaps.md](../../features/swaps.md), [features/payouts.md](../../features/payouts.md), [research/03-agent-spend-safety](../03-agent-spend-safety/README.md) (**six agent spend levels**), [agents/payout-agent/ROLE.md](../../../agents/payout-agent/ROLE.md), [prize-requirements](../prize-requirements/README.md), [NEEDS](../../NEEDS.md) #5b/#5c/#12–17, open question #3 (payout token).

Raw Parallel report (5 Dec 2026): [parallel-research.md](./parallel-research.md) · interaction `trun_f09332c00d854cc8b20ba532658c089e`.

## Product rule (locked)

```text
Uniswap = FUND / CONVERT into treasury
Bloxchain = PAY listed worker (or revert unlisted)
ENS = resolve who gets paid
```

**Demo invariant:** one Uniswap conversion whose **output lands in the BasicAccount**, then one **successful** governed payout to a listed worker, then one **on-chain reject** for an unlisted address. A disabled button is not a blocked payout.

## Where blockchain + Uniswap come in (use cases)

| # | Use case | Prize it serves | In MVP? |
|---|---|---|---|
| **A** | Organiser funds treasury: ETH/tokenA → payout token via Uniswap; **recipient = BasicAccount** | Uniswap + ParticleCS “composable stacks” | **Yes — primary** |
| **B** | Payout agent requests ERC-20 transfer to ENS-resolved worker; relay broadcasts | ParticleCS multi-actor + agent spend safety | **Yes — primary** |
| **C** | Same request to unlisted address → **on-chain revert** | ParticleCS allow/block demo | **Yes — never cut** |
| **D** | Audit log: swap tx hash + payout tx hash + AI verdict + receipt | Both prizes (evidence) | **Yes** |
| **E** | Review-before-settle for large payouts (and optional large fund) | ParticleCS direction | Small auto / big review |
| **F** | Treasury-held tokens swap out via allowlisted router on the account | Uniswap depth | **Optional / higher risk** — prefer A for hackathon |
| **G** | Uniswap pays worker directly / any address | — | **Out of scope** (ADR 009) |
| **H** | Custom v4 hooks / Continuity-only Uniswap track | — | **Out of scope** (From Scratch classic) |

## Recommended Uniswap path (Sepolia)

### First choice: Trading / Swapping API

Documented flow: `/check_approval` → `/quote` → `/swap`. Ethereum Sepolia is supported. App owns signing + submission; pin `x-universal-router-version`; **validate returned `recipient` equals BasicAccount** before the organiser signs.

Official:

- [Trading overview](https://developers.uniswap.org/docs/trading/overview)
- [Swapping API integration](https://developers.uniswap.org/docs/trading/swapping-api/integration-guide)
- [Supported chains](https://developers.uniswap.org/docs/trading/swapping-api/supported-chains)
- [Universal Router overview](https://developers.uniswap.org/docs/protocols/universal-router/overview)

### Fallback: v3 SwapRouter02 single-hop

Use when API/route fails but a known liquid pool exists. Encode `exactInputSingle` with `recipient = BasicAccount`. Keep SDK/calldata builder in `lib/swaps` even if demo deposits manually (SCOPE cut list #1).

### Why not agent-driven Universal Router on the treasury

Bloxchain’s basic guard is largely **target + selector**. Whitelisting router `execute` does **not** decode inner commands; whitelisting ERC-20 `transfer` alone does **not** constrain recipient. Prefer:

1. **Organiser EOA** (or Owner wallet) signs the Uniswap tx.
2. Swap **output recipient** fixed to BasicAccount address.
3. Agent only requests **attached payment / transfer** to allowlisted payees.

That still satisfies ADR 009 (Uniswap funds treasury; payee path unchanged) and is safer for a solo hackathon.

Sources: [Guard controller](https://docs.bloxchain.app/protocol/guard-controller), [guard-controller.md (protocol repo)](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/guard-controller.md), [five things the revert will teach you](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md).

## Sepolia reference addresses (verify on-chain before demo)

| Component | Address (from research snapshot — re-check docs) |
|---|---|
| WETH | `0xfff9976782d46cc05630d1f6ebab18b2324d6b14` |
| Circle test USDC | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` |
| v3 factory | `0x0227628f3F023bb0B980b67D528571c95c6DaC1c` |
| v3 SwapRouter02 | `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E` |
| v2 Router02 | `0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3` |
| v4 PoolManager | `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` |
| Universal Router (API-listed 2.1.2) | `0x7E4f6c5e954Da5c61B3423D81E2277431Ac043f3` |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` |

Docs: [v3 Ethereum deployments](https://developers.uniswap.org/docs/protocols/v3/deployments/v3-ethereum-deployments), [v2 deployments](https://developers.uniswap.org/docs/protocols/v2/deployments), [v4 deployments](https://developers.uniswap.org/docs/protocols/v4/deployments), [Circle USDC addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses).

**UNVERIFIED:** any specific WETH/USDC fee tier has enough Sepolia liquidity for the demo amount. Always fresh quote + simulate. Deployment ≠ liquidity.

## Bloxchain setup for this story

1. Deploy **BasicAccount** on Sepolia via official factory / `@bloxchain/contracts` + `@bloxchain/sdk` ([deployment](https://docs.bloxchain.app/developers/deployment), [for AI agents](https://docs.bloxchain.app/developers/for-ai-agents)).
2. Roles: Owner = organiser; Broadcaster = relay; Recovery = backup; **AGENT_REQUESTER** = payout agent (request only).
3. Allowlist **worker payee addresses** + payout token `transfer` under the attached-payment / payee selectors the pinned SDK documents (`ATTACHED_PAYMENT_RECIPIENT_SELECTOR` / `ERC20_TRANSFER_SELECTOR` — confirm on pinned version).
4. Optional (path F only): allowlist Uniswap router + approve spender — **not** required if funding is EOA→treasury (path A).
5. Prove guard: listed pay succeeds; unlisted reverts **because of recipient policy**.

## MVP wire shape (`lib/swaps` + organiser fund)

```text
Organiser UI “Fund treasury”
  → server quote (Uniswap API or SwapRouter02 builder)
  → show minOut / impact / recipient (= BasicAccount)
  → organiser wallet signs
  → confirm treasury token balance + explorer link
  → later: payout agent request → relay → allow / block
```

Suggested env (names are project conventions):

| Var | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CHAIN_ID=11155111` | Public | Sepolia |
| `NEXT_PUBLIC_BLOXCHAIN_ACCOUNT_ADDRESS` | Public | Treasury recipient for swaps + pay source |
| `NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS` | Public | ERC-20 workers receive |
| `UNISWAP_API_KEY` | Server only | Trading API (if used) |
| `SEPOLIA_RPC_URL` | Server | Quotes / receipts |
| Existing `BLOXCHAIN_*` keys | Server | Agent signer + relay only |

Never put private keys in `NEXT_PUBLIC_*` or the repo.

## Prize checklist (Uniswap + Bloxchain)

| Requirement | Evidence |
|---|---|
| Integrate Uniswap API or AMM | Live swap tx **or** cut-list #1 with SDK/calldata still in repo + README pointers |
| Root `FEEDBACK.md` Uniswap section | File |
| [Uniswap Developer Feedback Form](https://developers.uniswap.org/hackathon-feedback) | Form + link to `FEEDBACK.md` |
| `@bloxchain/contracts` + `@bloxchain/sdk` + official deployments | Deps + account address |
| Allowed + rejected action on-chain | Two explorer links |
| Root `FEEDBACK.md` Bloxchain section + [Builder form](https://forms.gle/DKkTisEkeEeh7nay7) | File + note in write-up |
| README points to swap + payout code lines | Reviewer path |

## Cut list (aligned with SCOPE)

1. Live Uniswap swap → keep `lib/swaps` builder + README; fund by direct deposit for Bloxchain demo (disclose: not a live Uniswap demo).
2. Treasury-originated swaps / multi-hop custom routing / v4 hooks.
3. Never cut: ENS resolve of payee, Bloxchain allow + block.

## What this means for the build

- Implement **path A** first (organiser Uniswap → BasicAccount).
- Open question #3: prefer a Sepolia ERC-20 with a **quoted** liquid pair into it (research candidate: Circle test USDC) — owner still confirms.
- Do **not** expand SCOPE into Uniswap-as-payout or open marketplace.
- Owner ask before switching ADR 009 wording from “allowlist router on account” to “EOA fund only” as the sole path — research recommends EOA fund as default; router allowlist remains optional for path F.

## UNVERIFIED (must prove before claiming)

- Live Sepolia quote + simulation for the chosen pair/amount.
- API/`swap` calldata actually sends tokens to BasicAccount (not only the funding signer).
- Pinned Bloxchain SDK path: listed payout success + unlisted recipient-policy revert.
- Swap + both payout txs + ENS live demo recorded.
