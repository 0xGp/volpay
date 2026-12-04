# ADR 008: GitHub security / bug-bounty proof in MVP

**Status:** Accepted (owner decision, 4 Mar 2026)

## Context

Owner asked whether Volpay can expand from event volunteers / DAO contributors to **developer bug bounties** and **security PR** workflows on GitHub. GitHub PR proof was previously roadmap / cut-list only. Owner chose option **2**: rewrite SCOPE to include it for the hackathon demo.

## Decision

- MVP has **two proof types** on the same task board:
  1. `signed_check_in` — event volunteer path (EIP-712 desk-lead code).
  2. `github_security_pr` — developer path (merged GitHub PR as proof for an assigned security/bug-bounty task).
- Same rules as choice **A**: organiser **assigns** worker ENS at task create (not an open bug-bounty marketplace).
- Hard facts for GitHub: PR merged, bound to the task’s repo/issue (as configured), task not paid before. Then AI checklist + on-chain money rules (ADR 004).
- If time runs out: mock/fixture the GitHub merge check; keep the UI and payout path (see SCOPE cut list).

## Consequences

- [SCOPE.md](../SCOPE.md) in-scope items 3–6 updated; GitHub PR removed from “out of scope / describe only”.
- Needs a GitHub token (or demo fixture) — [NEEDS.md](../NEEDS.md).
- Demo should show both proof types; at least one completes an allowed payout.
- Competitor overlap with Wei / Dework increases; differentiation remains ENS identity + Bloxchain governed allow/block.
