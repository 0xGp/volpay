# SCOPE: Volpay

Deadline: **Sun 6 Dec 2026, 18:00 WAT**. Solo. Target: submit **Sun 15:00–16:00 WAT**.

Owner expansion (4 Mar 2026): MVP includes **two audiences / proof types** — event volunteers (signed check-in) and developers (GitHub security / bug-bounty PR). See [ADR 008](decisions/008-github-security-bounty-proof.md).

## End goal

A live demo on Sepolia where:
- an organiser posts a small task for a worker with an ENS name (volunteer **or** developer bug/security bounty),
- the worker submits proof (signed check-in **or** merged GitHub PR),
- the AI proof-verifier checks it,
- the payout agent requests payment from a Bloxchain governed account,
- **one allowed payout** reaches a listed worker, and
- **one blocked payout** to an unlisted address reverts on-chain.

## In scope (hackathon MVP)

| # | Item | Where |
|---|---|---|
| 1 | ENSv2 parent name on Sepolia (e.g. `volpay.eth`) with subnames for the payout agent (`payout.volpay.eth`) and 2 workers (`amaka.`, `tunde.`) | blockchain/ens |
| 2 | One Bloxchain BasicAccount on Sepolia: Owner = organiser, Broadcaster = relay, custom role AGENT_REQUESTER = payout agent, allowlist of worker addresses | blockchain/particlecs-bloxchain |
| 3 | Task board: create task (title, checklist, bounty, proof type, worker ENS name). Proof types: **signed_check_in** \| **github_security_pr** | app/(organiser), lib/tasks |
| 4a | Proof submit for **signed check-in code** (desk lead signs an EIP-712 message) — event volunteer path | app/(worker), lib/proofs |
| 4b | Proof submit for **GitHub security / bug-bounty PR** (PR URL; hard checks: merged, linked repo/issue, not paid before) — developer path | app/(worker), lib/proofs |
| 5 | Hard fact checks per proof type; task not paid before | lib/verification |
| 6 | AI checklist verdict: pass / fail / unsure + reason per item (check-in checklist **or** security-fix checklist) | agents/proof-verifier-agent |
| 7 | Auto-pay rule: small + hard proof + listed worker. Else organiser review | lib/payouts, app/api |
| 8 | Payout agent signs request; relay (Broadcaster) submits | agents/payout-agent, blockchain/particlecs-bloxchain |
| 9 | Dashboard: ENS lookup, tasks, proof + AI verdict + tx log, allowed/blocked badges | app/(organiser) |
| 10 | Audit log of every decision | lib/audit-log |
| 11 | Public GitHub repo, README, FEEDBACK.md, 2–4 min video, live demo link | root, deploy |

## Out of scope (do not build now)

- Full bug-bounty marketplace (open apply, triage queue, severity scoring platforms). MVP = **assigned** security/bounty task to a worker ENS (same as choice A).
- Photo/link AI checks (photo tasks go to organiser review).
- Reputation text records, ENSIP-28 signed consent, ENSIP-31 payment preferences.
- Per-employee agents, task allocation / hire marketplace.
- Daily spending limit contract (Bloxchain has no built-in daily cap; not needed for demo).
- Mainnet ENS (bonus only).
- Tachi / Bitcoin Signet, Hedera, Uniswap.
- Multi-tenant organisers, payments on chains other than Sepolia.

## Definition of done (per task)

A task is done only when all are true:
1. It is in scope (checked against the list above).
2. Code is written with doc comments on every function.
3. Tests exist and ran; output saved or linked. Report the **number of tests run** (a "passed" with 0 tests is vacuously true).
4. Docs updated (feature doc, module map, file tracking).
5. Evidence attached: test output, tx hash or explorer link.
6. Supervisor verdict: VERIFIED. NOT VERIFIED or INCONCLUSIVE = not done.

## Demo acceptance criteria

| # | Criterion | Evidence |
|---|---|---|
| 1 | One **allowed** payout on Sepolia to a listed worker | Sepolia explorer tx link, success |
| 2 | One **blocked** payout on Sepolia to an unlisted address | Sepolia explorer tx link, reverted, with reason |
| 3 | ENS names resolve (`volpay.eth`, `payout.`, `amaka.`) live, no hard-coded values | Screen recording + live link |
| 4 | Working **live demo link** (ENS: "a video alone won't qualify") | URL |
| 5 | 2–4 min demo video | URL |
| 6 | Public GitHub repo with setup, architecture, explorer/tx links | URL |
| 7 | Root `FEEDBACK.md` + Bloxchain Builder Feedback Form done, noted in write-up | File + form confirmation |
| 8 | Partner prizes picked: ENS + ParticleCS | Hacker Dashboard |
| 9 | Demo shows **both** proof types in the product (check-in **and** GitHub security PR), with at least one path completing an allowed payout | Video + live UI |

## Cut list (drop in this order if time runs out)

1. Live GitHub API for PR proof → fixture/mocked merged-PR response for demo only (still show the developer path in UI).
2. Full security AI checklist depth → short fixed checklist + scripted/simple model verdict.
3. Reputation or task text records on worker names.
4. Photo AI checks.
5. Real LLM: use a fixed checklist with a simple model call, or scripted verdicts for the demo.
6. Organiser review UI: approve from the Bloxchain Platform instead.
7. Event check-in path (only if forced — prefer keeping both; drop live GitHub first).

## Top risks

- **Bloxchain SDK learning curve** (off-chain meta-transaction signing). Fallback: agent writes a `.bloxmeta.json` file, imported and broadcast in bloxchain.app.
- **Fake proof:** photos can be reused. Keep photos for organiser review. GitHub: require **merged** PR + uniqueness (task not paid before).
- **ENS must matter:** show the agent paying the address it resolved from the worker's name.
- **Crowded theme:** Execution Market and Wei already pay bounties after checks. Stress the governed account and the **event volunteer + developer security bounty** mix.
- **Too much scope:** two proof types. If late, mock GitHub merge checks (cut list #1); do not drop on-chain allow/block demo.
