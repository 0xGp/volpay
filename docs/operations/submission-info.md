# Submission info — Agentic Markets

Source: [ETHGlobal Agentic Markets — rules, submission, judging](https://ethglobal.com/events/agenticmarkets/info/details). Checked 6 Dec 2026.

Paste the sections below into the hacker dashboard. Partner prizes for this submission: **ENS** and **ParticleCS (Bloxchain)** only. Uniswap is not a selected prize ([ADR 009](../decisions/009-uniswap-treasury-fund.md) superseded).

Judges score the five categories in [judging-stand.md](judging-stand.md). This file is the project description and the required AI attribution.

## Project

Volpay is a contributor market board: organisers list bounties with typed tags (max 3), workers set skill tags and **Take over** so the agent claims tag overlaps (rules — no LLM for match), and the organiser assigns an exclusive GitHub↔ENSv2 payee. After assign, the worker agent watches GitHub for the human’s PR. Pay still requires a signed structured receipt and a ParticleCS (Bloxchain) allowlist — the payout agent may only **request**; it never holds treasury keys.

A pull-request URL is not proof. The worker signs a structured receipt: repo, pull-request number, merge commit, issue, worker ENS, task id.

## How AI is used in the product

Two runtime agents sit on the money path. A language model is only the checklist reader. Code and the chain decide whether money moves.

| Step | Who | What it does | What it must not do |
|---|---|---|---|
| 0. Match | Market board ([ADR 010](../decisions/010-marketplace-matching.md)) | List → claim → assign exclusive GitHub↔ENS; agent polls PRs after assign | Pay before assign; treat URL as proof |
| 1. Hard facts | Code (`lib/github/hard-facts.ts`, `app/api/proofs/route.ts`) | Signature, merged PR, merge SHA, repo and issue binding, worker ENS, not already paid | Ask a model whether the PR merged |
| 2. Proof-verifier | Checklist agent ([ROLE](../../agents/proof-verifier-agent/ROLE.md)) | PASS / FAIL / UNSURE plus a reason per checklist item | Override a failed hard fact, pay anyone, write the worker’s PR |
| 3. Payout agent | Deterministic requester (`lib/payouts/decide.ts`) | After facts pass and the checklist is not FAIL, resolve the worker ENS and sign an AGENT_REQUESTER payout **request** | Hold Owner, Broadcaster, or Recovery; pay a raw address; call a DEX |
| 4. Chain | Bloxchain allowlist | Pay a listed worker, or revert an unlisted payee | Trust the UI badge as settlement |

The model never produces the payout. Failed hard facts force the checklist to FAIL. A FAIL checklist refuses the request. UNSURE holds the bounty for the organiser. A queued request is not a paid payout until a confirmed chain transaction exists.

### What is running today

| Piece | Status |
|---|---|
| GitHub hard facts on a signed receipt (live PR when `GITHUB_TOKEN` is set, otherwise fixtures) | Running in `POST /api/proofs` |
| Checklist verdict | **Not a live model call.** Failed facts → FAIL. Facts pass and the client sent no verdict → scripted UNSURE with fixed reasons. A caller may pass `aiVerdict`. |
| Proof-verifier prompt | Draft only: [proof-verifier-prompt.md](../prompts/proof-verifier-prompt.md). OpenAI Structured Outputs is researched, not wired ([research 07](../research/07-openai-proof-verifier/README.md)). |
| Payout agent request | Running in Postgres via `decideAgentPayout`. Badge stays **waiting** until Bloxchain submit is configured. |
| On-chain allow and block | **Not verified.** Needs the governed account, agent signer, and Sepolia RPC. |

Do not tell judges that OpenAI scored a live checklist, or that a Sepolia payout already settled, unless an explorer link exists.

## How AI tools were used to build (required attribution)

ETHGlobal allows ChatGPT, Claude, Copilot, Cursor, and similar tools when the submission says where they were used, and when people still directed the work. Spec-driven work must ship the specs, prompts, and plans in the repo.

| What | Where | Who directed it |
|---|---|---|
| Product decisions: name, stack, ENSv2 on Sepolia, Bloxchain roles, signed receipt, two prizes | [docs/decisions/](../decisions/README.md), [SCOPE.md](../SCOPE.md) | Owner. Agents do not change money rules. |
| Build rules and agent roles | [AGENTS.md](../../AGENTS.md), [agents/](../../agents/README.md) | Owner, written so coding agents stay in scope |
| Feature and test specs | [docs/features/](../features/README.md), [test/features/](../../test/features/README.md) | Spec first, then implementation |
| Verifier, supervisor, and no-hallucination prompts | [docs/prompts/](../prompts/README.md) | In-repo so judges can see the direction, not only the output |
| App, API routes, and domain code | `app/`, `lib/` | Cursor coding agents, reviewed against those specs |

Coding agents assisted the implementation. They did not choose the payout rules, and they are not the worker who merges the security fix. The worker’s pull request is human. Volpay does not ship an agent that writes that fix and then pays itself.

## Demo line (about 30 seconds)

An organiser assigns a security bounty to a worker’s ENS name. The worker merges the pull request and signs a receipt. Code checks the merge commit. The checklist agent marks pass, fail, or unsure. The payout agent requests the bounty for that ENS name. The governed account pays a listed worker and reverts an unlisted address.
