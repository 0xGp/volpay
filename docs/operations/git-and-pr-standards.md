# Git and PR standards

Canonical contributor guide: [../../CONTRIBUTING.md](../../CONTRIBUTING.md)  
Repo: [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay)

## Industry conventions we follow

| Practice | Volpay rule |
|---|---|
| Conventional Commits | `feat` / `fix` / `docs` / `test` / `refactor` / `chore` / `ci` / `perf` |
| Protected `main` | Production only. Changes via PR from `dev`. No force-push |
| Integration `dev` | Finished work branches merge here before production |
| Branch names | `ui/…` for interface; `feat/…`, `fix/…`, `docs/…`, `chore/…`, `test/…` otherwise |
| PR target | Work PRs open into `dev`. A release PR opens from `dev` into `main` |
| PR titles | Same conventional style as commits |
| Docs | Same change updates the feature doc, test spec, and file-tracking |
| Merge strategy | Merge the work branch into `dev`. Squash is fine when the owner wants one commit |
| Secrets | Never commit `.env`, keys, or seed phrases |
| Scope | PR must map to [SCOPE.md](../SCOPE.md) or an accepted ADR |

## Templates in repo

| Path | Purpose |
|---|---|
| [.github/PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md) | Summary, test plan, scope check |
| [.github/ISSUE_TEMPLATE/bug_report.md](../../.github/ISSUE_TEMPLATE/bug_report.md) | Bugs |
| [.github/ISSUE_TEMPLATE/feature_request.md](../../.github/ISSUE_TEMPLATE/feature_request.md) | Features (scope gate) |
| [.github/CODEOWNERS](../../.github/CODEOWNERS) | Default review owner `@0xGp` |

## Owner: enable branch protection on GitHub

After the first push to `main`:

1. Open **Settings → Branches → Add branch protection rule** for `main` and for `dev`.
2. Enable **Require a pull request before merging**.
3. Enable **Require approvals** (1+) if you use co-reviewers; solo hackathon may still require PR-only path.
4. Disable force pushes and branch deletion.
5. Later: require CI status checks when a workflow exists.

## Local clone checklist

```bash
# If this folder is not yet a git repo:
git init
git remote add origin https://github.com/0xGp/volpay.git
git fetch origin
# Then commit and push per CONTRIBUTING.md (owner must approve first commit/PR).
```

## Related

- PR review workflow: [../workflow/05-pr-review.md](../workflow/05-pr-review.md)
- Agent rules: [../../AGENTS.md](../../AGENTS.md)
