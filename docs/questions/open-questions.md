# Open questions

| # | Question | Owner answer |
|---|---|---|
| 1 | Product name **Volpay** accepted. Confirm Sepolia ENS availability of volpay.eth. | Name accepted |
| 2 | What bounty counts as "small" vs "big"? | |
| 3 | Payout token on Sepolia: test ERC-20 or Sepolia ETH? | |
| 4 | Stack is Next.js only (ADR 001 accepted). Confirm Drizzle + Vercel Postgres or Neon at deploy time. | Owner chose Next.js only |
| 5 | Register `volpay.eth` on Sepolia: available? (UNVERIFIED on ENSv2) | |
| 6 | Which LLM provider for the proof-verifier? | |
| 7 | Hosting is Vercel (ADR 001). Confirm Vercel Postgres vs Neon. | Vercel accepted |

## Out-of-scope suggestions (parking lot)
- GitHub PR proof, reputation records, per-worker agents, daily cap contract.
- Open hire / job-board marketplace: agent browses worker profiles, researches, hires (owner chose **A** — assigned worker ENS at task create; 2026-03-04).
- Hire notification email when a worker is selected.
- Worker stake → verify → refund escrow mechanics (MVP money rules stay allowlist + governed account).
- Random task allocation across a pool of agents.
- ~~Developer bug bounties / security PRs on GitHub~~ → **Accepted into MVP** (owner option 2, 4 Mar 2026). See [ADR 008](../decisions/008-github-security-bounty-proof.md) and [SCOPE](../SCOPE.md). Still **not** an open bug-bounty marketplace.
