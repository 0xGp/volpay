# Volpay: governed contributor payouts on Sepolia

*Research snapshot: 5 December 2026. Recommendation, not a claim that the demo has already been deployed or tested.*

## Problem

Teams need an agent to prepare contributor payouts without giving it unrestricted treasury authority. Volpay separates **funding** from **payment**: an organiser converts funds into the payout token using Uniswap, with the Bloxchain BasicAccount as the swap recipient; a separate governed action pays a listed worker. Under ADR 009, Uniswap never selects a worker or bypasses the allowlist.

**Demo invariant:** one real Uniswap conversion into the treasury, one successful governed payout to a listed worker, and one on-chain rejected attempt to pay an unlisted address. A disabled UI button or an off-chain denial is not the rejected on-chain action.

## Official Uniswap options on Sepolia

| Option | Fit for Volpay |
|---|---|
| **Trading/Uniswap API** | Recommended first attempt. The API finds routes and builds calldata; your app handles wallet signing and submission. Its documented flow is `/check_approval` → `/quote` → `/swap`. Ethereum Sepolia is supported. Pin `x-universal-router-version` and validate the returned transaction and recipient. [6] [3] |
| **Universal Router** | Current general-purpose command router for v2/v3/v4 swaps, wrapping and Permit2. Powerful, but its `execute` payload is opaque to Bloxchain's basic target/selector guard. Use it from the organiser's funding wallet, not as an unrestricted agent capability. [20] [8] |
| **v3 SwapRouter02** | Good raw-calldata fallback for a known, liquid, single-hop pool. `exactInputSingle` includes token pair, fee, recipient and minimum output; you must source a real quote and handle approvals. [18] |
| **v2 Router02** | Another direct, older AMM option, if a suitable pair actually has liquidity. Deployment alone does not prove a usable pair. [12] |
| **v4 / SDKs** | `@uniswap/v3-sdk`, `@uniswap/v4-sdk` and `@uniswap/smart-order-router` are useful for custom routing or encoding. SDKs do not sign or execute transactions; you own RPC, pool state, routing/version compatibility and execution. v4 does not require Volpay to build a custom hook. [6] [1] |

**Sepolia reference addresses — verify against the linked docs and chain before use:**

| Component | Address |
|---|---|
| WETH | `0xfff9976782d46cc05630d1f6ebab18b2324d6b14` |
| Circle test USDC | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` |
| v2 factory / Router02 | `0xF62c03E08ada871A0bEb309762E260a7a6a880E6` / `0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3` |
| v3 factory / SwapRouter02 | `0x0227628f3F023bb0B980b67D528571c95c6DaC1c` / `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E` |
| v4 PoolManager | `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` |
| Universal Router **2.1.2**, API-listed | `0x7E4f6c5e954Da5c61B3423D81E2277431Ac043f3` |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` |

Sources: Uniswap v2 deployments, v3 Ethereum deployments, v4 deployments, API chains and versions, and Circle token addresses. [12] [11] [7] [3] [19]

The API documentation lists 2.1.2 as its current default, but warns defaults can change. Pin the version rather than assuming all router addresses or SDK decoders are interchangeable. A newer router release is separately documented; do not substitute it for the API-listed address without checking version support. [3] [21]

**Liquidity:** WETH and Circle USDC are candidates, not a verified liquid pair. Obtain a fresh Sepolia quote, check fee tier/pool, liquidity, price impact and minimum output, then simulate the exact transaction. Testnet liquidity and API availability can change; never infer liquidity from a deployment address. If no route works, use the fallback below, and disclose that the live swap was not demonstrated.

## Bloxchain + Uniswap allowlist pattern

1. **Provision** a Sepolia BasicAccount through the official factory/package, not the implementation template. Set **Owner = organiser**, **Broadcaster = relay**, and add `AGENT_REQUESTER` as a custom role with only the intended request permission. Never make the agent Owner, Broadcaster or Recovery. Use current official deployment addresses from `@bloxchain/contracts`; a fresh account also needs schema, whitelist and role permissions configured. [13] [14] [15]
2. **Fund outside the treasury:** the organiser's separate funding wallet signs an ETH→payout-token or tokenA→payout-token swap whose output recipient is fixed to the BasicAccount. This design spends the organiser wallet's inputs; it is **not** a conversion of tokens already held in the treasury. Check the signed transaction actually delivers the intended token to the treasury before broadcasting.
3. **Pay through Bloxchain:** configure the attached-payment path with listed worker addresses under `ATTACHED_PAYMENT_RECIPIENT_SELECTOR` and the conventional payout-token contract under `ERC20_TRANSFER_SELECTOR`. Configure the primary execution selector/target and explicit RBAC grants too; the default `executeWithPayment` schema alone does not grant Owner permission. Use the SDK's supported request/review/execute workflow, with organiser approval and relay execution as configured. Confirm the exact custom-role action bits on the pinned version. [4] [4]
4. **Prove the guard:** submit the same governed payment path for a listed worker and an unlisted address. Capture the success receipt and the on-chain rejection/revert evidence, including explorer links. Ensure rejection happens because the recipient policy is enforced, not because of an unrelated missing permission or balance.

**Important security boundary:** the generic guard checks **target + selector**, not arbitrary calldata. Whitelisting ERC-20 `transfer(address,uint256)` alone allows any recipient and amount; whitelisting a router's `execute` permits its inner commands. A token `approve` selector likewise cannot by itself constrain allowance or spender. A whitelist is not a spend limit. Do not grant the agent broad treasury token transfers, router calls, approvals or Permit2 capabilities and claim that the worker list protects them. [8] [16]

If treasury-held assets must be converted, that is a separate, higher-risk design: the account would need the relevant router target/selector and, for ERC-20 input, approval to the actual spender. Organiser review is not an on-chain decoder or cap. Use a separately audited amount/recipient-aware control before claiming this path enforces ADR 009. For the preferred external-wallet flow, any ERC-20 approval or Permit2 signature belongs to that wallet, not the BasicAccount. The API also documents a proxy-approval alternative; use only the actual spender returned by the selected workflow, never a guessed router address. [17]

## Volpay use cases: in and out of scope

**In:** fund a contributor pool in its payout token; agent proposes a payout from verified work records; organiser reviews it; relay executes; show transaction and policy evidence. ENS can provide the agent a genuinely resolvable, discoverable identity, while Bloxchain provides authority and Uniswap supplies the funding conversion. ParticleCS explicitly encourages multi-actor, review-before-settle and composable designs. [2] [9]

**Out:** using swap recipients as worker payees; arbitrary-address router payouts; unattended treasury approvals; pretending a UI allowlist is an on-chain rule; building a v4 hook just for a prize; Hedera or Tachi integrations. The separate Uniswap Continuity prize is not the From Scratch target; the classic prize accepts other Uniswap integrations. [1]

## MVP wire shape + environment

```text
app/organiser/fund/       quote, review, sign, receipt
app/payouts/              propose, approve/execute, success + rejection
app/api/uniswap/          server-side API proxy; never expose API key
lib/swaps/quote.ts        token/chain/amount, quote + expiry/slippage
lib/swaps/build.ts        build and validate recipient/calldata/target
lib/swaps/sdk-fallback.ts optional SDK/raw single-hop encoding
lib/bloxchain/            account, role setup, payment request, receipts
lib/ens/                  live agent-name resolution
```

Suggested configuration: `NEXT_PUBLIC_CHAIN_ID=11155111`, `NEXT_PUBLIC_SEPOLIA_RPC_URL`, `NEXT_PUBLIC_BASIC_ACCOUNT_ADDRESS`, `NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS`, `NEXT_PUBLIC_ENS_AGENT_NAME`; server-only `UNISWAP_API_KEY`, `SEPOLIA_RPC_URL` and, only if required, a securely managed relay credential. Keep the organiser's signing key in their wallet; never put a private key in `NEXT_PUBLIC_*` or the repository. Treat names as project conventions, not official SDK environment-variable names.

**Funding flow:** select input and exact amount → fetch quote with treasury output recipient → show input, output, price impact, min-out, expiry, chain and recipient → simulate → organiser signs → confirm treasury token balance and link receipt. For ERC-20 inputs, handle only the approvals required by the chosen API route. The API's quote and transaction-building steps are distinct from signing. [6]

**Fallback:** retain the SDK/raw-calldata integration and document the attempted quote; deposit payout tokens directly into the BasicAccount to unblock the Bloxchain demo. Label this honestly: a direct deposit is **not** the required live Uniswap swap, and may weaken or fail the intended Uniswap demonstration. Do not manufacture a swap receipt.

## Prize checklist

- **All:** publish an open-source repo with meaningful incremental event-time commits. Classic From Scratch disallows pre-event project-specific code/design/assets; distinguish public starter material. Select ENS, ParticleCS and Uniswap as the three partner prizes in the submission. The published deadline is **Sunday 6 December 2026, 12:00 pm EST**; submit a 2–4-minute video. [5]
- **Uniswap classic:** actually integrate the API or AMM; include `FEEDBACK.md`, complete the Uniswap Developer Feedback Form with its link, and point README reviewers to the relevant contracts and code lines. Useful feedback sections: integration attempted, what worked, friction/bugs, suggested improvements and reproducible links. These headings are suggestions, not stated mandatory headings. [1]
- **ParticleCS:** use latest public `@bloxchain/contracts` and `@bloxchain/sdk` and current official deployments, at least one governed account on a supported network, public setup/architecture/transaction links, and a 2–4-minute demo showing both on-chain allowed and rejected actions. Complete the Bloxchain Builder Feedback Form and note completion. [2]
- **ENS:** implement real ENSv2 agent identity/discoverability, with a Sepolia or Mainnet registered name that resolves dynamically; submit a **working live demo link**, not video alone. A decorative or hard-coded name is insufficient. [9]

## Cut-list

Prioritise the three receipts and one working user journey. Cut multi-hop custom routing, treasury-originated swaps, custom hooks, batching, automated payee discovery and extra chains before cutting on-chain recipient enforcement. Keep ENS resolution minimal but functional if entering that prize.

## UNVERIFIED before submission

- A particular Sepolia WETH/USDC pool and fee tier has sufficient live liquidity for the intended amount; test an actual quote and simulation.
- The chosen API route accepts a different output recipient from the funding signer and its returned calldata sends the token directly to the BasicAccount; validate rather than assume. Router version, contract code, allowance target, slippage and deadline must match the selected flow.
- The pinned Bloxchain SDK's exact custom-role grants and attached-payment primary execution path produce a successful listed payout and a recipient-policy rejection for an unlisted address. The source documents the components, not this specific end-to-end Volpay configuration.
- A swap, both payout outcomes, and the ENS live demo exist until the team runs and records them. Direct-deposit fallback does not satisfy the stated live-swap demo.

## References

1. *ETHGlobal*. https://ethglobal.com/events/agenticmarkets/prizes
2. *ETHGlobal*. https://ethglobal.com/events/agenticmarkets/prizes/particlecs
3. *Supported Chains & Tokens | Uniswap Developers*. https://developers.uniswap.org/docs/trading/swapping-api/supported-chains
4. *Guard controller*. https://docs.bloxchain.app/protocol/guard-controller
5. *ETHGlobal | Agentic Markets*. https://ethglobal.com/events/agenticmarkets/info/details
6. *Trading Overview | Uniswap Developers*. https://developers.uniswap.org/docs/trading/overview
7. *Uniswap v4 Deployments | Uniswap Developers*. https://developers.uniswap.org/docs/protocols/v4/deployments
8. *Bloxchain-Protocol/docs/guard-controller.md at main · PracticalParticle/Bloxchain-Protocol · GitHub*. https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/guard-controller.md
9. *ETHGlobal*. https://ethglobal.com/events/agenticmarkets/prizes/ens
10. *Swapping API Integration Guide | Uniswap Developers*. https://developers.uniswap.org/docs/trading/swapping-api/integration-guide
11. *Ethereum Deployments | Uniswap Developers*. https://developers.uniswap.org/docs/protocols/v3/deployments/v3-ethereum-deployments
12. *Uniswap v2 Deployments | Uniswap Developers*. https://developers.uniswap.org/docs/protocols/v2/deployments
13. *Deploy the Protocol | ParticleCS Docs*. https://docs.bloxchain.app/developers/deployment
14. *Bloxchain-Protocol/docs/getting-started.md at main · PracticalParticle/Bloxchain-Protocol · GitHub*. https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md
15. *For AI agents*. https://docs.bloxchain.app/developers/for-ai-agents
16. *Bloxchain-Protocol/docs/five-things-the-revert-will-teach-you.md at main · PracticalParticle/Bloxchain-Protocol · GitHub*. https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md
17. *Swapping with Proxy Approval | Uniswap Developers*. https://developers.uniswap.org/docs/trading/swapping-api/concepts/no-permit2-workflow
18. *swap-router-contracts/contracts/interfaces/IV3SwapRouter.sol at main · Uniswap/swap-router-contracts · GitHub*. https://github.com/Uniswap/swap-router-contracts/blob/main/contracts/interfaces/IV3SwapRouter.sol
19. *USDC contract addresses*. https://developers.circle.com/stablecoins/usdc-contract-addresses
20. *Universal Router Overview | Uniswap Developers*. https://developers.uniswap.org/docs/protocols/universal-router/overview
21. *Releases · Uniswap/universal-router · GitHub*. https://github.com/Uniswap/universal-router/releases
