# Judging stand — Agentic Markets

Source: [rules, submission, and judging](https://ethglobal.com/events/agenticmarkets/info/details). Checked 6 Dec 2026.

Finalist judging is five categories, same bar for the async screen and the live room. Live slot: **4 minutes demo, 3 minutes Q&A**. Partner prizes (ENS, ParticleCS) are judged asynchronously and do not use this screen’s ranking. Project description and AI attribution: [submission-info.md](submission-info.md).

Say **verified** only with a test log, explorer link, or transaction hash. Otherwise say the path is built and waiting.

## 1. Technicality

The problem is paying a named contributor without trusting a screenshot or a pasted URL, and without giving an agent the treasury keys.

Volpay stacks three independent gates:

1. **Code** checks a signed receipt against GitHub: merged, SHA match, repo and issue bind, worker ENS, not paid before (`lib/github/hard-facts.ts`).
2. **The checklist agent** scores the task list. It cannot override a failed fact (`app/api/proofs/route.ts`, [ADR 004](../decisions/004-ai-verification-layers.md)).
3. **The chain** allowlist is the only thing that can settle. The payout agent holds AGENT_REQUESTER only (`lib/payouts/decide.ts`, [ADR 003](../decisions/003-bloxchain-governed-account.md)).

ENS is the payee lookup, not a label. A raw `0x` payee is blocked before a request is treated as payable.

**Gap to say out loud:** the checklist is still a rules result (FAIL on bad facts, scripted UNSURE when facts pass). The live model call is specified in [research 07](../research/07-openai-proof-verifier/README.md) and [the prompt](../prompts/proof-verifier-prompt.md), and is not wired. On-chain allow and block are not verified until the Bloxchain account is configured.

## 2. Originality

Bounty bots already pay after a merge. Volpay’s difference is who matches work, who is allowed to ask for pay, and what counts as proof.

- The **market board** lists bounties with free-typed tags; worker **Take over** claims on tag overlap (rules, no LLM); organiser assigns one exclusive GitHub↔ENS payee ([ADR 010](../decisions/010-marketplace-matching.md)). Matching is not open pay-anyone.
- After assign, the worker agent **polls GitHub** for the human’s PR (webhooks stretch). Proof is still a **signed structured receipt**, not a URL.
- The checklist agent **reads** the proof. It does not write the pull request and does not pay.
- The payout agent **requests**. The governed account can still revert.

That split is the product: agents can match and verify, and still cannot move the treasury without ENS + allowlist.

## 3. Practicality

An organiser can connect GitHub, post an assigned bounty, and review a receipt. A worker can record a merged pull request, sign the receipt, and see the verdict. Pay bounty writes a payout row bound to the merge commit and the ENS payee. Failed facts, a failed checklist, a SHA mismatch, or a non-ENS payee are refused. A closed-unmerged pull request shows no merge commit and no payment.

A queued request stays **waiting**. It is not marked paid, and it does not invent a transaction hash. Settlement needs `BLOXCHAIN_ACCOUNT_ADDRESS`, the agent signer, and `SEPOLIA_RPC_URL`.

**Usable today:** assign, receipt, hard facts, checklist gate, payout request in Postgres. **Not usable as a finished payment:** Sepolia settlement. Demo acceptance still requires one allowed and one blocked transaction ([SCOPE](../SCOPE.md)).

## 4. Usability

The organiser proof desk (`/organiser/proofs/[id]`) shows receipt fields, the full merge commit when GitHub says merged, hard-fact rows, the checklist verdict, and a validation debate when the gate is held. The worker desk (`/worker/tasks/[id]`, `/worker/submit/[id]`) is enter PR number, read the merge SHA, sign. Payee display is GitHub profile plus ENSv2 (`pay → …`).

There is no organiser “reject payout” button. Rejected means GitHub cancelled, deleted, or closed the pull request without a merge.

## 5. WOW factor

The moment to leave in the room: the same merge commit is on the receipt, in the checklist, and on the payout request, addressed to an ENS name the agent resolved. Then show the governed account **refusing** a payee that is not on the allowlist. The agent asked. The account said no.

That only lands with an explorer link. Until then, show the waiting badge and say settlement is the next step, not a completed payout.

## Questions judges ask

**What inspired this?**  
Volunteers and security contributors wait on a person to notice a merged fix and send funds. A URL is easy to fake. An agent with a hot wallet is worse. Volpay keeps the person who did the work, checks the merge in code, lets a checklist agent read the rest, and lets a governed account be the only payer.

**What tools, and why?**  
Next.js, Postgres, ENSv2 on Sepolia, Bloxchain for the account, GitHub for the merge facts. Cursor and the specs in this repo assisted the build; the specs, ADRs, and prompts are in the tree ([submission info](submission-info.md)). The product model is reserved for the checklist. It is not used to author the worker’s fix.

**What was hard?**  
Binding a signature, a merge SHA, an ENS name, and a requester role so a pass from the checklist still cannot pay the wrong address. Keeping the UI honest when chain keys are absent: waiting, not a fake success.

## 4-minute order

1. Assign a bounty to a worker ENS (30s).
2. Merged PR → signed receipt → hard facts (60s).
3. Checklist pass / unsure / fail, and the payout button staying disabled on fail (60s).
4. Payout agent request for that merge and that ENS name (45s).
5. Allowed payee vs blocked payee. If chain is live, explorer. If not, say waiting and do not claim paid (45s).

## Do not claim

- OpenAI (or any model) scored a live checklist, until `POST /api/proofs` calls one.
- A payout is paid, until a Sepolia transaction hash exists.
- The payout agent holds the treasury.
- Uniswap is part of this submission.
