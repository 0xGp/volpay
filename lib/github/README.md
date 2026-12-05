# lib/github

GitHub REST for Volpay’s org-bounty path (research 06).

| Mode | When | Behaviour |
|---|---|---|
| `fixture` | No `GITHUB_TOKEN` (or `GITHUB_MODE=fixture`) | Mock PR fixtures + mock user search |
| `live` | `GITHUB_TOKEN` set | `GET /repos/.../pulls/{n}`, `GET /search/users` via native fetch (no Octokit) |

Hard facts consume a normalized `GithubPullSnapshot` (merged, merge SHA, author, linked issues from PR body). Signature / ENS / payout layers stay in `lib/mock/verify-proof` and later `lib/verification`.

API routes: `app/api/github/pulls/...`, `app/api/github/users`.

Self-test: `npx --yes tsx lib/github/github.selftest.ts`
