# lib/claims

Market claims: worker interest on listed tasks; organiser accept → assign; agent **Take over** on tag overlap.

| File | Role |
|---|---|
| [`claims.ts`](claims.ts) | create/list/accept/reject + `agentTakeOverClaims` |
| [`claims.selftest.ts`](claims.selftest.ts) | list → claim → assign |

API: `POST /api/tasks/[id]/claims`, `GET /api/claims`, `POST /api/claims/[id]/accept|reject`, `POST /api/workers/me/takeover`.
