# lib/claims

Market claims: worker interest on listed tasks; organiser accept → assign; agent **Take over** on tag overlap.

| File | Role |
|---|---|
| [`claims.ts`](claims.ts) | create/list/accept/reject + `agentTakeOverClaims` |
| [`capacity.ts`](capacity.ts) | Max 2 pickups/day + max 2 unresolved |
| [`capacity.selftest.ts`](capacity.selftest.ts) | Capacity unit tests |
| [`claims.selftest.ts`](claims.selftest.ts) | list → claim → assign |

API: `POST /api/tasks/[id]/claims`, `GET /api/claims`, `POST /api/claims/[id]/accept|reject`, `POST /api/workers/me/takeover`.
