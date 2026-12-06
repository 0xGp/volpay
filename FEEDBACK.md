# FEEDBACK.md

Shared partner feedback file for [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay).

## ParticleCS / Bloxchain

Form: https://forms.gle/DKkTisEkeEeh7nay7

Account: `0x38063B5C589E7bFF0e64f630A4B60eFde39c09fE` (Sepolia BasicAccount, official BasicFactory).

Role grant (inner work succeeded): https://sepolia.etherscan.io/tx/0xe6585958312d3f6301a4bd222dbd73a8971c0f84209f491a91d9278be31579c5

Token allowlist: https://sepolia.etherscan.io/tx/0xf1b11b68dba80edcc1fed5a96f20ded80b8e3eeecd519f95cf0990c4c2df1025

### Problems encountered

The outer transaction can look fine while the role was not granted.

- Minting the account worked. `cloneBloxDeterministic` from the official factory produced a new contract, not the connected wallet. Mint: https://sepolia.etherscan.io/tx/0x432833e769734ce9432c376353eaa87b55746fd08722afe7de76b1f0690f3f54
- Granting `AGENT_REQUESTER` did not. Three role batches mined with an outer receipt of success, and the account recorded the inner work as `FAILED` with revert data `0x`:
  - https://sepolia.etherscan.io/tx/0x6b7e980f6955e5280352adadff63ca30d4f57c89252f89f46132f9f32bb8426d
  - https://sepolia.etherscan.io/tx/0xedf390f8f9cba3efe825ddbbc486f8eed668fb9bb75ef57851650201961411d6
  - https://sepolia.etherscan.io/tx/0x20a8b122b059c4c5a2d091eb7a03b7f6596ed30519cf8a30881d55c069598468
- Calling `executeRoleConfigBatch` directly, as the account, succeeded and measured about **3.3M gas**. The same calldata under 1.5M gas reverted with empty data. The meta-transaction path forwards only the gas left after the signature and record writes. `eth_estimateGas` stops as soon as the **outer** call succeeds, and the account catches the inner revert, so the estimate never includes the batch. `gasLimit: 0` (the documented “forward all remaining gas”) and a 5M inner cap both still delivered about 2.2M. The batch ran out of gas and the log was `revert data 0x`.
- Fix that worked: inner gas `4_500_000` and an explicit outer cap of `14_000_000` on `roleConfigBatchRequestAndApprove`, so estimation cannot shrink the transaction. After that, `getRole` returned `AGENT_REQUESTER`, one wallet, not protected. The agent holds sign-only (`bitmap 8`) on `transfer(address,uint256)` and `requestAndApproveExecution`. It does not hold Owner, Broadcaster, or Recovery.
- A second SDK footgun, before the gas issue: `sdk.ROLES.BROADCASTER_ROLE` is `toHex(keccak256(...))`, so the value is 66 bytes. The contract expects `bytes32`. The call reverted with `Size of bytes ... does not match expected size (bytes32)`. `EngineBlox.BROADCASTER_ROLE` is the 32-byte hash.
- The Runtime RBAC guide still shows `signMessage({ raw })`. That is personal_sign. The account checks an EIP-712 digest. `MetaTransactionSigner.signMetaTransaction` is the path that verified.
- The older guide encodes `CREATE_ROLE` as `(string, uint256, tuple[])`. The deployed `executeRoleConfigBatch` decodes `(string roleName, uint256 maxWallets)` only. The SDK encoder matches the contract. The guide does not.

### What we built

The Agentic Markets ParticleCS direction is several actors under on-chain rules: routine operations run on rules that were approved in advance, sensitive ones stay held for a person, and the account composes with another system. Volpay uses one Sepolia BasicAccount for that. ENS names the worker. The payout agent may only request. The account is what can pay.

| Actor | On this account | What they may do |
|---|---|---|
| Owner | Organiser key | Sign role and allowlist changes |
| Broadcaster | Relay key | Submit a signed request |
| `AGENT_REQUESTER` | Payout agent `0x5FDeE05b82929322DeEED314F90D82d63Bb83a06` | Sign an ERC-20 transfer request only |
| Recovery | Backup key | Not used by the agent |

A routine payout is a request the agent is already allowed to sign. A payee that is not allowlisted, or a bounty the organiser fund does not cover, stays held or blocked. The agent never holds Owner, Broadcaster, or Recovery.

Qualification this repo is aimed at: latest public `@bloxchain/contracts` and `@bloxchain/sdk`, official BasicFactory addresses, one account on Sepolia, setup in `lib/bloxchain/README.md` and `blockchain/particlecs-bloxchain/README.md`, and the explorer links above. The 2–4 minute video still has to show one allowed payout and one rejected payout enforced on this account. This file is the builder feedback. The form is not submitted yet.

Code: `lib/bloxchain/configure-payout.ts`, `scripts/configure-bloxchain-payout.ts`.

### What worked

Official factory mint, owner-signed role batch, broadcaster submit, and the token allowlist once the inner gas was high enough to finish.

### What was confusing or missing

`gasLimit: 0` reads as “use whatever gas is needed.” On this path it means “whatever is left,” and what is left is not enough for a role batch. A successful outer receipt is not a granted role. `sdk.ROLES.*` is not a `bytes32`.

### Bugs found

Caught inner reverts are reported as outer success, with empty revert data when the inner call runs out of gas. `sdk.ROLES.BROADCASTER_ROLE` is double-encoded.

### Suggestions

Document the gas the role batch actually needs, and make `waitForTransactionAndAssertInner` the example after every config write. Export role hashes as `bytes32`, not `toHex` of a hash. Point the sign example at `signMetaTransaction`.

Form completed? no

## Uniswap Foundation

Form: https://developers.uniswap.org/hackathon-feedback

Fill near submission:

- What we integrated (treasury fund swap on Sepolia — see ADR 009)
- README pointers to Uniswap integration code (paths / lines)
- What worked well
- What was confusing or missing
- Bugs found
- Suggestions
- Form completed? (yes/no + date)
