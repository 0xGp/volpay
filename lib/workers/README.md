# lib/workers

Worker identity: exclusive **GitHub login ↔ org ENSv2** (`{login}.{ENS_PARENT_NAME}`).

## Live

| File | Role |
|---|---|
| [`workers.ts`](workers.ts) | upsert / connect / exclusive conflict / `agentOn` toggle |
| [`agent-toggle.selftest.ts`](agent-toggle.selftest.ts) | Off blocks Take over |

OAuth callback (`/api/github/callback`) marks the worker connected in DB.  
`GET /api/workers/me` returns connected profile + their live GitHub tasks.
