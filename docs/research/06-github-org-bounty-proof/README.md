# 06: GitHub for org security bounties (Volpay use case)

## Problem

Volpay’s **core narrative** is organiser GitHub-connected **org bounties** + ENSv2 payees. The worker does not paste a PR URL. They submit a **signed structured proof receipt**; the server must confirm against GitHub (or a demo fixture) that the PR is merged, SHA/repo/issue bind, and author matches the assigned worker’s GitHub login.

Related: [ADR 008](../../decisions/008-github-security-bounty-proof.md), [features/proofs.md](../../features/proofs.md), [SCOPE](../../SCOPE.md) item 4b, [NEEDS](../../NEEDS.md) #5.

## What Volpay uses GitHub for

| Actor | GitHub job in product |
|---|---|
| **Organiser** | Connect org/repo (OAuth or install). Create bounty from issue. Bind `repo` + `issue` on task. Assign worker ENSv2. |
| **Worker** | Connect GitHub login (profile). Open PR against assigned issue. After merge, sign receipt with `prNumber` + `mergeCommitSha`. |
| **Volpay server** | Hard facts: PR `merged`, `merge_commit_sha` match, issue link, author ↔ ENS GitHub login. Optional: fetch commit/diff for AI checklist. |

Out of scope: open claim marketplace, treating URL paste as proof, worker bidding on issues.

## Official links (start here)

| Need | Link |
|---|---|
| REST API overview | https://docs.github.com/en/rest |
| Pull requests API | https://docs.github.com/en/rest/pulls/pulls |
| Get a pull request | https://docs.github.com/en/rest/pulls/pulls#get-a-pull-request |
| List PR commits | https://docs.github.com/en/rest/pulls/pulls#list-commits-on-a-pull-request |
| Issues API | https://docs.github.com/en/rest/issues/issues |
| Issue events (timeline / linked) | https://docs.github.com/en/rest/issues/events |
| Commits / commit status | https://docs.github.com/en/rest/commits/commits |
| OAuth Apps (user connect) | https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app |
| OAuth scopes | https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps |
| GitHub Apps (org install — preferred long-term) | https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps |
| GitHub App permissions | https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app |
| Fine-grained PAT | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens |
| Webhooks (optional later) | https://docs.github.com/en/webhooks |
| Rate limits | https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api |
| Octokit.js (optional client) | https://github.com/octokit/octokit.js |
| Creating a GitHub App (dashboard) | https://github.com/settings/apps |
| Creating an OAuth App | https://github.com/settings/developers |
| Org settings → GitHub Apps | `https://github.com/organizations/ORG/settings/apps` |

Demo repo today: [https://github.com/0xGp/volpay](https://github.com/0xGp/volpay).

## Auth options for this hackathon

| Option | When to use | Pros | Cons |
|---|---|---|---|
| **A. Fine-grained PAT** (server `GITHUB_TOKEN`) | Fastest live hard-facts for one org/repo | Simple env; no OAuth UI | Shared secret; user-scoped; rotate by hand |
| **B. OAuth App** | Organiser + worker “Connect GitHub” in UI | Per-user login; profile `login` for ENS bind | Coarse scopes; `repo` is broad for private repos |
| **C. GitHub App** (org install) | Best fit for “org connected” story | Fine permissions; install on org; installation tokens | More setup (app id, private key, install id) |

**MVP recommendation**

1. **Demo / cut-list #2:** fixtures in `lib/mock/` (already) — no live API.  
2. **Live hard facts (minimal):** Option **A** fine-grained PAT on `0xGp/volpay` (Contents: Read, Issues: Read, Pull requests: Read, Metadata: Read).  
3. **Connect GitHub UI:** Option **B** OAuth for worker `login` + organiser org list; still use server token or installation token for PR verify.  
4. **Post-hackathon:** Option **C** GitHub App installed on the org.

### Fine-grained PAT permissions (minimum)

Repository access: only the bounty repo(s).

| Permission | Access |
|---|---|
| Metadata | Read-only |
| Contents | Read-only (optional; for commit/diff AI) |
| Issues | Read-only |
| Pull requests | Read-only |

Create: https://github.com/settings/personal-access-tokens/new  

### OAuth App scopes (if using B)

For **public** repos, often no scope or `public_repo` is enough for PR reads. For **private** org repos, OAuth Apps need `repo` (broad) — see [Scopes for OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps). Prefer a GitHub App for private org access.

Suggested OAuth scopes for Volpay connect UX on public demo repos:

- `read:user` — worker profile / login  
- `read:org` — list orgs the organiser belongs to (membership only; not private repo contents)  

Callback URL example (local): `http://localhost:3000/api/github/callback`  
Callback (Vercel): `https://YOUR_DEPLOY.vercel.app/api/github/callback`

### GitHub App permissions (if using C)

| Permission | Access |
|---|---|
| Metadata | Read |
| Issues | Read |
| Pull requests | Read |
| Contents | Read (AI checklist on merge commit) |

Subscribe later (optional): `pull_request` / `issues` webhooks for “merged → notify organiser”.

## Hard-fact → API map

Receipt fields from ADR 008: `repo`, `prNumber`, `mergeCommitSha`, `issue`, `workerEns`, `taskId`, `signature`.

| Hard fact | How to verify with GitHub |
|---|---|
| Repo matches task | Compare receipt `repo` to task `repo` (string `owner/name`) |
| PR merged | `GET /repos/{owner}/{repo}/pulls/{prNumber}` → `merged === true` ([Get a pull request](https://docs.github.com/en/rest/pulls/pulls#get-a-pull-request)) |
| Merge SHA match | Same response → `merge_commit_sha` equals receipt `mergeCommitSha` (after merge; meaning depends on merge / squash / rebase — see GitHub docs on that field) |
| Issue binding | Task `issue` (e.g. `#12`) appears in PR `body` / `closing_issues` / timeline, or linked via GraphQL `closingIssuesReferences` (GraphQL optional). MVP: require `Fixes #N` / `Closes #N` in PR body or fixture `linkedIssues` |
| Author ↔ worker | PR `user.login` matches `mockEnsGithubLogins[workerEns]` / stored GitHub login for that ENSv2 |
| Signature / ENS / not paid | Off GitHub — Volpay crypto + DB ([verify-proof](../../../lib/mock/verify-proof.ts)) |

### Example: fetch PR (server-side)

```bash
curl -sL \
  -H "Accept: application/vnd.github+json" \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  "https://api.github.com/repos/0xGp/volpay/pulls/42"
```

Check JSON fields: `merged`, `merge_commit_sha`, `user.login`, `html_url`, `body`, `base.ref`.

### Example: issue

```bash
curl -sL \
  -H "Accept: application/vnd.github+json" \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  "https://api.github.com/repos/0xGp/volpay/issues/12"
```

## Env vars (no secrets in git)

Add to local `.env` only (see [`.env.example`](../../../.env.example)):

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Fine-grained PAT or installation token for hard facts |
| `GITHUB_OWNER` | Default org/user (e.g. `0xGp`) |
| `GITHUB_REPO` | Default repo name (e.g. `volpay`) |
| `GITHUB_OAUTH_CLIENT_ID` | OAuth App client id (Connect GitHub UI) |
| `GITHUB_OAUTH_CLIENT_SECRET` | OAuth App secret (server only) |
| `GITHUB_OAUTH_REDIRECT_URI` | Callback URL |
| `GITHUB_APP_ID` | GitHub App id (option C) |
| `GITHUB_APP_INSTALLATION_ID` | Org install id |
| `GITHUB_APP_PRIVATE_KEY` | PEM private key (server only; never log) |

Never commit tokens. Never log `.env` or PEMs ([AGENTS.md](../../../AGENTS.md)).

## Product flow (GitHub path)

```text
Organiser Connect GitHub (org/repo)
        → Create bounty from issue → assign worker ENSv2
Worker Connect GitHub (login) → notified → agent/work → open PR → merge
Worker Sign receipt (repo, prNumber, mergeCommitSha, issue, workerEns, taskId)
Volpay  GET PR → hard facts → AI checklist → Bloxchain pay ENSv2 address
```

UI-first today: mock connect + fixtures (`MOCK_CONNECTED_GITHUB`, `mockGithubPrFixtures`). Live API is SCOPE cut list #2 if time runs out.

## Setup checklist (owner)

1. Public repo for the prize: https://github.com/0xGp/volpay  
2. Create **fine-grained PAT** with PR/Issues/Metadata read on that repo → `GITHUB_TOKEN`  
3. (Optional UI) Create **OAuth App** at https://github.com/settings/developers → set callback → client id/secret  
4. (Optional) Create **GitHub App**, install on `0xGp`, store app id + install id + private key  
5. Confirm a real merged PR exists for demo **or** keep mock fixtures  
6. Bind worker ENS → GitHub login in app data (`tunde.volpay.eth` → `tunde-dev`)  
7. Wire `lib/proofs` / verification to call Get Pull Request instead of fixtures when `GITHUB_TOKEN` is set  

## What it means for the build

| Module | Job |
|---|---|
| `lib/mock/*` | Fixtures + self-tests until live token |
| `lib/proofs` / `lib/verification` | Call GitHub REST; map hard facts |
| `app/api/github/*` | OAuth callback + token exchange (optional) |
| `app/organiser` | Connect org/repo; bind issue |
| `app/worker` | Connect login; submit signed receipt |

## UNVERIFIED / risks

- Exact GraphQL fields for “closing issues” without parsing PR body — prefer body convention `Fixes #N` for MVP.  
- `merge_commit_sha` semantics differ for merge vs squash vs rebase — document which merge method the demo repo uses.  
- Rate limits on shared PAT during live judging — cache PR GET by `(repo, prNumber)`.  
- OAuth `repo` scope is too broad for production private orgs — plan GitHub App after demo.

## Sources

- [REST API endpoints for pull requests](https://docs.github.com/en/rest/pulls/pulls)
- [Get a pull request](https://docs.github.com/en/rest/pulls/pulls#get-a-pull-request)
- [Scopes for OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)
- [Creating an OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
- [About creating GitHub Apps](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps)
- [Managing personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [Rate limits for the REST API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
- [Octokit.js](https://github.com/octokit/octokit.js)
- [ADR 008](../../decisions/008-github-security-bounty-proof.md)
