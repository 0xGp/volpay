# lib/proofs

Receive proof submissions (signed check-in code, **signed GitHub proof receipt**). Store in Postgres.

## Live

| File | Role |
|---|---|
| [`proofs.ts`](proofs.ts) | submit/get/list proofs; marks task reviewing |

API: `GET/POST /api/proofs` — POST runs `verifyGithubHardFacts` (live GitHub when `GITHUB_TOKEN` / `GITHUB_MODE=live`).

Worker Submit desk posts here after signing the structured receipt.
