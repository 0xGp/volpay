# ADR 008: GitHub security / bug-bounty proof in MVP

**Status:** Accepted (owner decision, 4 Mar 2026)  
**Amendment:** Accepted — URL → digital proof receipt (owner product lock, Mar 2026)

## Context

Owner asked whether Volpay can expand from event volunteers / DAO contributors to **developer bug bounties** and **security PR** workflows on GitHub. GitHub PR proof was previously roadmap / cut-list only. Owner chose option **2**: rewrite SCOPE to include it for the hackathon demo.

Early SCOPE wording said the worker pastes a **PR URL**. That under-specified proof: a URL is easy to copy, does not bind worker ENS / task id / merge SHA, and is not a signed claim. The product lock clarifies that proof is a **structured digital receipt** with an EIP-712-style worker signature.

## Decision

- MVP has **two proof types** on the same task board:
  1. `signed_check_in` — event volunteer path (EIP-712 desk-lead code). **Thin second path** kept for SCOPE demo criterion “both proof types”.
  2. `github_security_pr` — **core narrative**: organiser GitHub-connected org bounties + ENS. Developer path uses a **signed structured proof receipt**, not a bare URL.
- Receipt fields (minimum): `repo`, `prNumber`, `mergeCommitSha`, `issue`, `workerEns`, `taskId` (+ `signedAt`, `signature`).
- Same rules as choice **A**: organiser **assigns** worker ENS at task create (not an open bug-bounty / claim marketplace).
- Organiser mock-connects a GitHub repo; creates bounty from issue/PR; binds repo/issue on the task.
- Hard facts for GitHub: valid worker signature on the receipt; PR merged; merge SHA match; repo/issue bind; ENS resolves and matches assignment; task not paid before. Then AI checklist (on merge commit) + on-chain money rules ([ADR 004](004-ai-verification-layers.md)).
- If time runs out: mock/fixture the GitHub merge check and signature; keep the UI and payout path (see SCOPE cut list).

## Consequences

- [SCOPE.md](../SCOPE.md) in-scope item **4b** and related wording use **signed structured receipt**, not PR URL paste.
- [features/proofs.md](../features/proofs.md) documents the receipt model and UI-first migration note.
- Needs a GitHub token (or demo fixture) — [NEEDS.md](../NEEDS.md).
- Demo should show both proof types; at least one completes an allowed payout.
- Competitor overlap with Wei / Dework increases; differentiation remains ENS identity + Bloxchain governed allow/block + **signed receipt** (not URL paste).
- Open claim marketplace stays **out of scope** — [open-questions.md](../questions/open-questions.md) parking lot.
