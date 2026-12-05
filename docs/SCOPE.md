# SCOPE: Volpay

Deadline: **Sun 6 Dec 2026, 18:00 WAT**. Solo. Target: submit **Sun 15:00–16:00 WAT**.

Owner expansions:
- (4 Mar 2026) Two proof types: event check-in + GitHub security / bug-bounty PR — [ADR 008](decisions/008-github-security-bounty-proof.md).
- (4 Mar 2026) Uniswap as **treasury fund rail** only (third partner prize) — [ADR 009](decisions/009-uniswap-treasury-fund.md).
- (Mar 2026) GitHub proof = **signed structured receipt** (not URL paste); organiser GitHub-connected ENS-bound org bounties — ADR 008 amendment.

## End goal

A live demo on Sepolia where:
- an organiser mock-connects a GitHub repo, posts a small **assigned** bounty (from issue/PR) for a worker ENS (volunteer check-in **or** developer security bounty — core narrative is GitHub org bounties + ENS),
- optionally the treasury is **funded/converted** into the payout token via **Uniswap** (governed account / allowlisted router),
- the worker submits proof (signed check-in **or** a **signed structured GitHub proof receipt** — not a bare PR URL),
- hard facts then AI checklist then Bloxchain allowlist (three layers, [ADR 004](decisions/004-ai-verification-layers.md)),
- the payout agent requests payment from a Bloxchain governed account,
- **one allowed payout** reaches a listed worker, and
- **one blocked payout** to an unlisted address reverts on-chain.

## In scope (hackathon MVP)

| # | Item | Where |
|---|---|---|
| 1 | ENSv2 parent name on Sepolia (e.g. `volpay.eth`) with subnames for the payout agent (`payout.volpay.eth`) and 2 workers (`amaka.`, `tunde.`) | blockchain/ens |
| 2 | One Bloxchain BasicAccount on Sepolia: Owner = organiser, Broadcaster = relay, custom role AGENT_REQUESTER = payout agent, allowlist of worker addresses; **allowlist Uniswap router** (and required spend targets) for treasury fund swaps | blockchain/particlecs-bloxchain |
| 3 | Task board: create task (title, checklist, bounty, proof type, worker ENS name). Proof types: **signed_check_in** \| **github_security_pr** | app/(organiser), lib/tasks |
| 4a | Proof submit for **signed check-in code** (desk lead signs an EIP-712 message) — thin event-volunteer path (demo criterion) | app/(worker), lib/proofs |
| 4b | Proof submit for **GitHub security / bug-bounty**: worker submits **signed structured proof receipt** (`repo`, `prNumber`, `mergeCommitSha`, `issue`, `workerEns`, `taskId` + EIP-712-style signature). URL alone is **not** proof. Hard checks: signature, merged PR, SHA match, repo/issue bind, ENS resolve, not paid before | app/(worker), lib/proofs |
| 5 | Hard fact checks per proof type; task not paid before | lib/verification |
| 6 | AI checklist verdict: pass / fail / unsure + reason per item (check-in checklist **or** security-fix checklist on merge commit) | agents/proof-verifier-agent |
| 7 | Auto-pay rule: small + hard proof + listed worker. Else organiser review | lib/payouts, app/api |
| 8 | Payout agent signs request; relay (Broadcaster) submits | agents/payout-agent, blockchain/particlecs-bloxchain |
| 8b | **Uniswap treasury fund:** one Sepolia swap (ETH or token A → payout ERC-20) into the Bloxchain account via Uniswap stack (SDK/router). Does **not** set the worker payee — ENS + allowlist still do | lib/swaps, app/(organiser), blockchain |
| 9 | Dashboard: ENS lookup, tasks, proof + AI verdict + tx log, allowed/blocked badges; optional fund-treasury / last-swap status | app/(organiser) |
| 10 | Audit log of every decision (include swap tx if used) | lib/audit-log |
| 11 | Public GitHub repo, README (with Uniswap code pointers), FEEDBACK.md (Bloxchain **and** Uniswap sections), 2–4 min video, live demo link; partner forms for Bloxchain + Uniswap | root, deploy |

## Out of scope (do not build now)

- Full bug-bounty / **open claim marketplace** (open apply, self-claim, triage queue, severity scoring platforms). MVP = **assigned** security/bounty task to a worker ENS (same as choice A). Parked in [questions/open-questions.md](questions/open-questions.md).
- Treating a pasted **PR URL** as proof (must be signed structured receipt).
- Photo/link AI checks (photo tasks go to organiser review).
- Reputation text records, ENSIP-28 signed consent, ENSIP-31 payment preferences.
- Per-employee agents, task allocation / hire marketplace.
- Daily spending limit contract (Bloxchain has no built-in daily cap; not needed for demo).
- Mainnet ENS (bonus only).
- Tachi / Bitcoin Signet, Hedera.
- Using Uniswap as the **payout** to arbitrary addresses (bypass Bloxchain allowlist).
- Uniswap v4 hooks / Continuity-only Uniswap prize work (we are From Scratch; classic “Build with Uniswap” only).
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
| 6 | Public GitHub repo with setup, architecture, explorer/tx links; README points to Uniswap integration lines | URL |
| 7 | Root `FEEDBACK.md` (Bloxchain + Uniswap sections) + Bloxchain form + [Uniswap feedback form](https://developers.uniswap.org/hackathon-feedback) | File + form confirmations |
| 8 | Partner prizes picked: **ENS + ParticleCS + Uniswap** | Hacker Dashboard |
| 9 | Demo shows **both** proof types in the product (check-in **and** GitHub signed proof receipt), with at least one path completing an allowed payout | Video + live UI |
| 10 | Demo shows at least one **Uniswap fund/convert** into the treasury before (or beside) a governed payout | Video + explorer swap tx (or cut-list fallback noted) |

## Cut list (drop in this order if time runs out)

1. Live Uniswap swap on-chain → keep SDK/calldata builder + README pointers; fund treasury by direct deposit for the money demo (still submit Uniswap form if code path exists).
2. Live GitHub API for receipt hard facts → fixture/mocked merged-PR + mock EIP-712 receipt signature for demo only (still show the developer receipt path in UI).
3. Full security AI checklist depth → short fixed checklist + scripted/simple model verdict.
4. Reputation or task text records on worker names.
5. Photo AI checks.
6. Real LLM: use a fixed checklist with a simple model call, or scripted verdicts for the demo.
7. Organiser review UI: approve from the Bloxchain Platform instead.
8. Event check-in path (only if forced — prefer keeping both; drop live GitHub before dropping check-in).

**Never cut first:** ENS live resolve, Bloxchain allowed + blocked payout.

## Top risks

- **Bloxchain SDK learning curve** (off-chain meta-transaction signing). Fallback: agent writes a `.bloxmeta.json` file, imported and broadcast in bloxchain.app.
- **Fake proof:** photos can be reused. Keep photos for organiser review. GitHub: require **signed receipt** + **merged** PR + SHA/repo/issue bind + uniqueness (task not paid before). URL paste is insufficient.
- **ENS must matter:** show the agent paying the address it resolved from the worker's name on the receipt / task.
- **Uniswap Sepolia liquidity / addresses:** confirm official router and a liquid test pair before demo; fallback = cut list #1.
- **Crowded theme:** Execution Market and Wei already pay bounties after checks. Stress governed account + ENS + signed receipt + thin Uniswap fund rail.
- **Too much scope:** two proof types + Uniswap. Cut Uniswap live swap and GitHub live API before touching allow/block.
