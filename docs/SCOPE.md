# SCOPE: Volpay

Deadline: **Sun 6 Dec 2026, 18:00 WAT**. Solo. Target: submit **Sun 15:00–16:00 WAT**.

Owner expansions:
- (4 Mar 2026) Two proof types: event check-in + GitHub security / bug-bounty PR — [ADR 008](decisions/008-github-security-bounty-proof.md).
- (Mar 2026) GitHub proof = **signed structured receipt** (not URL paste); organiser GitHub-connected ENS-bound org bounties — ADR 008 amendment.
- (6 Dec 2026) Partner prizes = **ENS + ParticleCS only**. Uniswap fund rail dropped from demo target ([ADR 009](decisions/009-uniswap-treasury-fund.md) superseded). Theme = **AI agents** (proof-verifier + payout agent) with ENS identity and Bloxchain money rules.
- (6 Dec 2026) Task board = **market board**: list → claim → assign ([ADR 010](decisions/010-marketplace-matching.md)). Money rules **KEEP** ENS + Bloxchain.

## End goal

A live demo on Sepolia where:
- an organiser connects a GitHub repo and **lists** a bounty on the market board (volunteer check-in **or** developer security bounty — core narrative is GitHub org bounties + ENS),
- a worker agent (with skills/portfolio) **claims interest**; organiser (or organiser-agent vet) **assigns** → exclusive GitHub↔ENS payee,
- after assign, the worker agent **polls GitHub** for the human’s PR (signed receipt still required; URL alone is not proof),
- the treasury is funded by **direct deposit** into the Bloxchain governed account (no Uniswap required),
- the worker submits proof (signed check-in **or** a **signed structured GitHub proof receipt** — not a bare PR URL),
- hard facts then **AI proof-verifier agent** checklist then Bloxchain allowlist (three layers, [ADR 004](decisions/004-ai-verification-layers.md)),
- the **payout agent** requests payment from a Bloxchain governed account,
- **one allowed payout** reaches a listed worker, and
- **one blocked payout** to an unlisted address reverts on-chain.

## In scope (hackathon MVP)

| # | Item | Where |
|---|---|---|
| 1 | ENSv2 parent name on Sepolia (e.g. `volpay.eth`) with subnames for the payout agent (`payout.volpay.eth`) and 2 workers (`amaka.`, `tunde.`) | blockchain/ens |
| 2 | One Bloxchain BasicAccount on Sepolia: Owner = organiser, Broadcaster = relay, custom role AGENT_REQUESTER = payout agent, allowlist of worker addresses | blockchain/particlecs-bloxchain |
| 3 | Market board: list task (title, checklist, bounty, proof type, repo/issue, ≤3 free-typed tags); worker Take over / claim on tag overlap; agent capacity max **2/day** and max **2 unresolved** (409 when full); organiser assigns worker ENS. Proof types: **signed_check_in** \| **github_security_pr**. Matching rules-only — pay still ENS + Bloxchain ([ADR 010](decisions/010-marketplace-matching.md)) | app/(organiser), app/(worker), lib/tasks, lib/claims, lib/market |
| 4a | Proof submit for **signed check-in code** (desk lead signs an EIP-712 message) — thin event-volunteer path (demo criterion) | app/(worker), lib/proofs |
| 4b | Proof submit for **GitHub security / bug-bounty**: worker submits **signed structured proof receipt** (`repo`, `prNumber`, `mergeCommitSha`, `issue`, `workerEns`, `taskId` + EIP-712-style signature). URL alone is **not** proof. Hard checks: signature, merged PR, SHA match, repo/issue bind, ENS resolve, not paid before | app/(worker), lib/proofs |
| 5 | Hard fact checks per proof type; task not paid before | lib/verification |
| 6 | AI checklist verdict: pass / fail / unsure + reason per item (check-in checklist **or** security-fix checklist on merge commit) | agents/proof-verifier-agent |
| 7 | Auto-pay rule: small + hard proof + listed worker. Else organiser review | lib/payouts, app/api |
| 8 | Payout agent signs request; relay (Broadcaster) submits | agents/payout-agent, blockchain/particlecs-bloxchain |
| 8b | ~~Uniswap treasury fund~~ — **dropped** from demo (owner 6 Dec 2026). Optional code may remain; fund treasury by deposit | — |
| 9 | Dashboard: ENS lookup, tasks, proof + AI verdict + tx log, allowed/blocked badges; optional fund-treasury / last-swap status | app/(organiser) |
| 10 | Audit log of every decision (include swap tx if used) | lib/audit-log |
| 11 | Public GitHub repo, README (AI agents + ENS + Bloxchain), FEEDBACK.md (Bloxchain section), 2–4 min video, live demo link; partner forms for **ENS + ParticleCS / Bloxchain** | root, deploy |

## Out of scope (do not build now)

- Full bug-bounty **platforms** (severity scoring, open pay-anyone, triage queues beyond list/claim/assign). Matching market is **in** scope ([ADR 010](decisions/010-marketplace-matching.md)); money still requires assign → ENS → Bloxchain.
- Treating a pasted **PR URL** as proof (must be signed structured receipt).
- Photo/link AI checks (photo tasks go to organiser review).
- Reputation text records, ENSIP-28 signed consent, ENSIP-31 payment preferences.
- Autonomic hire across the whole org without a listed task; GitHub webhooks (poll-first).
- Daily spending limit contract (Bloxchain has no built-in daily cap; not needed for demo).
- Mainnet ENS (bonus only).
- Tachi / Bitcoin Signet, Hedera.
- Uniswap as partner prize or live fund/swap demo (owner dropped; ADR 009 superseded).
- Using Uniswap (or any DEX) as the **payout** to arbitrary addresses (bypass Bloxchain allowlist).
- A separate Particle account per organiser, and payments on chains other than Sepolia. Deposits are still isolated: a payout spends only the listing organiser's credited balance.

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
| 7 | Root `FEEDBACK.md` (Bloxchain section) + Bloxchain Builder Feedback Form | File + form confirmation |
| 8 | Partner prizes picked: **ENS + ParticleCS** | Hacker Dashboard |
| 9 | Demo shows **both** proof types in the product (check-in **and** GitHub signed proof receipt), with at least one path completing an allowed payout | Video + live UI |
| 10 | Demo shows **AI agents** in the money path: proof-verifier verdict + payout agent request (then relay → Bloxchain) | Video + live UI / audit |

## Cut list (drop in this order if time runs out)

1. Live GitHub API for receipt hard facts → fixture/mocked merged-PR + mock EIP-712 receipt signature for demo only (still show the developer receipt path in UI).
2. Full security AI checklist depth → short fixed checklist + scripted/simple model verdict.
3. Reputation or task text records on worker names.
4. Photo AI checks.
5. Real LLM: use a fixed checklist with a simple model call, or scripted verdicts for the demo — keep the agent *role* visible in UI.
6. Organiser review UI: approve from the Bloxchain Platform instead.
7. Event check-in path (only if forced — prefer keeping both; drop live GitHub before dropping check-in).

**Never cut first:** ENS live resolve, Bloxchain allowed + blocked payout, payout **agent** request path.

## Top risks

- **Bloxchain SDK learning curve** (off-chain meta-transaction signing). Fallback: agent writes a `.bloxmeta.json` file, imported and broadcast in bloxchain.app.
- **Fake proof:** photos can be reused. Keep photos for organiser review. GitHub: require **signed receipt** + **merged** PR + SHA/repo/issue bind + uniqueness (task not paid before). URL paste is insufficient.
- **ENS must matter:** show the agent paying the address it resolved from the worker's name on the receipt / task.
- **Crowded theme:** Execution Market and Wei already pay bounties after checks. Stress **AI agents** (verify + pay request) + governed account + ENS + signed receipt.
- **Too much scope:** two proof types. Cut GitHub live API before touching allow/block or the agent request path.
