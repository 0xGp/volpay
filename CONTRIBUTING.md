# Contributing to Volpay

Public repo: [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay)

Scope lock: build only what [docs/SCOPE.md](docs/SCOPE.md) lists. Out-of-scope ideas go to [docs/questions/open-questions.md](docs/questions/open-questions.md).

Full agent workflow: [docs/workflow/](docs/workflow/README.md). Commit and PR rules below follow common industry practice (**Conventional Commits** + small focused PRs).

## Branching

`dev` is the integration branch. `main` is production. Day-to-day work never lands on `main`.

| Rule | Detail |
|---|---|
| Production | `main` (protected; no direct commits; merge only when the owner releases) |
| Integration | `dev` — merge finished work here before production |
| Work branches | Create from latest `dev` |
| Interface | `ui/<short-slug>` |
| Other work | `feat/<short-slug>`, `fix/<short-slug>`, `docs/<short-slug>`, `chore/<short-slug>`, `test/<short-slug>` |
| Docs | Update the feature doc, test spec, and file-tracking in the same change |
| Lifetime | One concern per branch; delete after it merges to `dev` |

Examples: `ui/submission-table`, `feat/task-board`, `fix/ens-resolve`, `docs/ensv2-research`.

## Commits (Conventional Commits)

Format:

```text
<type>(optional-scope): <imperative summary>

[optional body]

[optional footer]
```

| Type | Use when |
|---|---|
| `feat` | New user-facing capability in scope |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `test` | Tests or test specs only |
| `refactor` | Internal change, no behaviour change |
| `chore` | Tooling, ignore files, non-product chores |
| `ci` | GitHub Actions / CI config |
| `perf` | Performance improvement |

Rules:

- Subject ≤ ~72 characters, imperative mood (“add”, not “added”).
- No secrets in commits (keys, `.env`, seed phrases).
- Prefer small commits that leave the tree green.
- Breaking changes: add `BREAKING CHANGE:` in the footer (rare for this hackathon).

Examples:

```text
feat(tasks): add create-task form with proof type
fix(verification): reject reused check-in codes
docs(ens): document ENSv2 payout path
test(proofs): add github_security_pr hard-fact specs
```

## Pull requests

1. Push the branch to `origin` (`git push -u origin HEAD`).
2. Open a PR into `dev` using the [PR template](.github/PULL_REQUEST_TEMPLATE.md).
3. Title uses the same Conventional Commit style as commits (e.g. `feat(tasks): add organiser task board`).
4. Fill **Summary**, **Test plan**, and **Scope check**.
5. Link related docs/ADR if behaviour or money rules change.
6. Wait for review (owner / supervisor checklist in [docs/workflow/05-pr-review.md](docs/workflow/05-pr-review.md)).
7. Merge into `dev` when the task is done. A release to production is a separate PR from `dev` into `main`.
8. Never `--force` push to `main` or `dev`. Do not skip hooks unless the owner explicitly asks.

### PR size

- Prefer one task / one concern per PR.
- If a change mixes docs + large code + chain setup, split when practical.

### Required checks before merge (manual until CI exists)

- [ ] In [SCOPE.md](docs/SCOPE.md)
- [ ] Docs updated (feature doc / ADR / file-tracking as needed)
- [ ] Tests or test specs added; report **number of tests run**
- [ ] No secrets in diff
- [ ] Supervisor / owner: VERIFIED or explicit accept of NOT VERIFIED risk

## GitHub branch protection (owner setup)

On [github.com/0xGp/volpay](https://github.com/0xGp/volpay) → Settings → Branches → protect `main` and `dev`:

1. Require a pull request before merging.
2. Require approvals: at least 1 (or yourself as sole owner via rules that still force the PR path).
3. Do not allow force pushes; do not allow deletions.
4. When CI exists: require status checks to pass.

Details: [docs/operations/git-and-pr-standards.md](docs/operations/git-and-pr-standards.md).

## First-time local ↔ GitHub

This workspace may need `git init` and `git remote add origin https://github.com/0xGp/volpay.git` before the first push. Do not commit `.env` or private keys.
