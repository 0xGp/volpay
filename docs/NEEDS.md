# NEEDS: what Godspower must provide or set up

No secrets here. Put keys only in a local `.env` (git-ignored) or a secret store.

## Accounts and access

| # | Need | Why | Notes |
|---|---|---|---|
| 1 | **GitHub repo** (public) | ParticleCS requires a public repo with setup, architecture, explorer/tx links | [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay) — enable branch protection on `main` per [operations/git-and-pr-standards.md](operations/git-and-pr-standards.md) |
| 2 | **ETHGlobal Hacker Dashboard** access | Submit title, description, repo, video; pick up to 3 partner prizes | Pick ENS + ParticleCS |
| 3 | **Hosting** for the live demo on **Vercel** | ENS prize: "Submit with a link to a working live demo, as a video alone won't qualify". ADR 001 accepted Vercel. | Plus a hosted Postgres (Vercel Postgres or Neon) |
| 4 | **LLM API key** for the proof-verifier | AI checklist verdict | Keep server-side only |
| 5 | **GitHub token** (server-side) | Hard fact checks for `github_security_pr` (merged PR, repo/issue binding) | Required for live GitHub path; demo may use fixtures if cut-list #1 |

## Sepolia testnet

| # | Need | Why | Notes |
|---|---|---|---|
| 6 | **Sepolia ETH** for gas (owner, relay, desk lead wallets) | Deploy account, register ENS, send payouts | Public Sepolia faucets |
| 7 | **MockUSDC** (ENSv2 Sepolia registration fee) | ENSv2 Sepolia registrar collects the fee in an ERC20; on Sepolia it is MockUSDC, whose `mint` anyone can call | Address: ENS docs Deployments table (Sepolia ENSv2) |
| 8 | Test ERC-20 or Sepolia ETH to fund the Bloxchain account | Payouts to workers | Small amounts only |

## ENS (ENSv2 on Sepolia)

| # | Need | Why |
|---|---|---|
| 9 | Register parent name (e.g. `volpay.eth`) in the Sepolia ENS app (https://sepolia.app.ens.domains) | Check availability first (UNVERIFIED on ENSv2) |
| 10 | Subnames: `payout.`, `amaka.`, `tunde.` (resolver records on the parent's Permissioned Resolver) | Worker and agent identity |
| 11 | Text records: `agent-context`, `agent-endpoint[web]` on the payout agent | ENSIP-26 |

## ParticleCS (Bloxchain)

| # | Need | Why |
|---|---|---|
| 12 | Deploy one **Bloxchain BasicAccount** on Sepolia (bloxchain.app or `create-account`) | Treasury that holds payout funds |
| 13 | **Owner** wallet (organiser) | Sets roles, allowlist, approves big payouts |
| 14 | **Broadcaster / relay** wallet (separate key) | Submits signed requests, pays gas |
| 15 | **Recovery** address (can be owner-controlled backup) | Required at deploy |
| 16 | **Agent signer** wallet with custom role AGENT_REQUESTER | Signs payout requests only |
| 17 | Allowlist: worker payout addresses | Listed workers only |
| 18 | **Desk lead** signer key for check-in codes | Signs EIP-712 check-in proof |
| 19 | Bloxchain Builder Feedback Form: https://forms.gle/DKkTisEkeEeh7nay7 | ParticleCS requirement |

## Wallets summary (all test keys, Sepolia only)

| Wallet | Role |
|---|---|
| Owner | Organiser |
| Broadcaster | Relay |
| Recovery | Backup |
| Agent signer | AGENT_REQUESTER |
| Desk lead | Signs check-in codes |
| Worker A, Worker B | Receive payouts |
