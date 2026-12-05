# 5. PR review canvas

Source: https://github.com/cursor/plugins/tree/main/pr-review-canvas

Repo: [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay). Commit/PR rules: [../../CONTRIBUTING.md](../../CONTRIBUTING.md), [../operations/git-and-pr-standards.md](../operations/git-and-pr-standards.md).

## What it does (summary)
Generates an interactive HTML walkthrough of a GitHub PR: fetches PR data with `gh api`, splits files into core vs mechanical changes, adds reviewer annotations, renders diffs with moved-code detection, ends with a review checklist.

## How we use it
1. Finish on a `ui/` / `feat/` / `fix/` / `docs/` branch with Conventional Commits. Docs are in the same change.
2. Open a PR into `dev` (use `.github/PULL_REQUEST_TEMPLATE.md`). Merge to `dev` when review passes. `main` stays the production branch.
3. Build the PR review canvas (HTML) for it.
4. The supervisor agent reviews the canvas against: scope, definition of done, invariants, tests run (with count), docs updated, no secrets.
5. Owner merges.
