# Open questions

| # | Question | Owner answer |
|---|---|---|
| 1 | Product name **Volpay** accepted. Confirm Sepolia ENS availability of volpay.eth. | Name accepted |
| 2 | What bounty counts as "small" vs "big"? | |
| 3 | Payout token on Sepolia: test ERC-20 or Sepolia ETH? (Uniswap fund path needs a swappable pair into this token.) | Research candidate: Circle **test USDC** on Sepolia after a live quote — [research/08](../research/08-uniswap-bloxchain-treasury/README.md). Owner confirm. |
| 4 | Stack is Next.js only (ADR 001 accepted). Confirm Drizzle + Vercel Postgres or Neon at deploy time. | Owner chose Next.js only |
| 5 | Register `volpay.eth` on Sepolia: available? (UNVERIFIED on ENSv2) | |
| 6 | Which LLM provider for the proof-verifier? | Research default: **OpenAI** + Structured Outputs — [research/07-openai-proof-verifier](../research/07-openai-proof-verifier/README.md). Owner confirm. |
| 7 | Hosting is Vercel (ADR 001). Confirm Vercel Postgres vs Neon. | Vercel accepted |

## Decisions locked (do not re-open in SCOPE)

- **Digital GitHub proof receipt** (not URL paste): worker submits structured fields + EIP-712-style signature; hard facts then AI then Bloxchain. See [ADR 008](../decisions/008-github-security-bounty-proof.md) amendment, [features/proofs.md](../features/proofs.md), [SCOPE](../SCOPE.md) item 4b.
- Core narrative: **GitHub org bounties + ENS**; `signed_check_in` remains a thin second path for demo criterion.
- MVP = **assigned** worker ENS only (choice A).

## Out-of-scope suggestions (parking lot)

- Reputation records, per-worker agents, daily cap contract.
- **Open claim / hire marketplace** (open apply, self-claim bounties, triage queue, severity scoring platforms, agent browses profiles and hires). Owner chose **A** — assigned worker ENS at task create (2026-03-04). **Parked — do not expand into SCOPE.**
- Agents browsing GitHub issues/PRs and **bidding** on cards (same marketplace shape). ENS avatars on cards are MVP UI; bidding is not.
- Per-organisation ENS trees (e.g. `amaka.acme.eth`) — MVP uses one parent `volpay.eth` subnames; multi-tenant org ENS is out of scope with multi-tenant organisers.
- Hire notification email when a worker is selected.
- Worker stake → verify → refund escrow mechanics (MVP money rules stay allowlist + governed account).
- Random task allocation across a pool of agents.
- ~~Developer bug bounties / security PRs on GitHub~~ → **Accepted into MVP** (owner option 2, 4 Mar 2026). Receipt clarification Accepted (Mar 2026). Still **not** an open bug-bounty marketplace.
- ~~Uniswap as third partner~~ → **Accepted** as treasury fund rail only (4 Mar 2026). See [ADR 009](../decisions/009-uniswap-treasury-fund.md). Not a payout-to-anyone path.
- AI agent that **vets contracts** and **competes on proposals** (governance / audit agent). Not essential for MVP; different product shape from proof→pay. Owner parked as suggestion 4 Mar 2026. Thin later option only: AI comments on submitted security PR diffs — not a proposal marketplace.

## Thin MVP accepted (UI)

- **ENS avatars on task cards** + mock `avatar` / `displayName` profiles (UI-first; live ENSIP-12 later).
- **Public guest board** at `/board` — read-only “public eye”; still assigned-worker only (no guest claim).
- **Worker GitHub UX** — connect GitHub, assignment notifications, human PR # → auto merge SHA → signed proof, top-left avatar wallet popover, `/worker/payouts` table. Still **assigned** ENS only (not agent bidding / hire marketplace). Coding-agent automation to implement the fix remains out of money path.
- **Organiser parity** — GitHub org connect banner, 3 KPI cards, notification bell, validation debate on proof review.
- **Identity split** — GitHub = profile; optional personal/legacy ENS = display; **ENSv2 under `volpay.eth` = only payout**. Task titles vary; payee is the assigned ENSv2.

## Next phase accepted (functionality — not marketplace)

- **GitHub user search on create-task** → dropdown (avatar + name) → map to org ENSv2 → **exclusive** 1:1 binding (GitHub ↔ ENS cannot be reused for someone else) → notify when that user **Connects GitHub**. Still organiser-assigned (choice A). Spec: [../phases/02-functionality-github-ens-assign.md](../phases/02-functionality-github-ens-assign.md).
