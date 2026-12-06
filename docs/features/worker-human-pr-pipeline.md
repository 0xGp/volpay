# Worker human PR pipeline (live)

## Goal

The worker desk records a **human** merged PR for an assigned bounty — not an AI coding-agent simulation. Enter PR number → Volpay fetches the merge commit SHA from GitHub → save writes Postgres and notifies the organiser.

## Flow

1. Organiser assigns a `github_security_pr` task with repo + issue (live).
2. Worker opens `/worker/tasks/[id]`.
3. Worker enters the **PR number** that closed the issue.
4. Client calls `GET /api/github/pulls/:owner/:repo/:number` (debounced). Merge SHA fills read-only when the PR is merged.
5. Worker clicks **Save · notify organiser** → `POST /api/tasks/[id]/pr`:
   - Re-checks the PR live
   - Writes `agent_pr_number`, `agent_merge_sha`, `agent_phase = pr_ready`
   - Inserts an organiser `desk_notifications` row
6. Worker dashboard (`/worker`) polls `/api/workers/me` and shows PR # + short SHA.
7. Organiser bell polls `/api/notifications?audience=organiser`. Unread rows are highlighted. Read rows stay plain (no tint, icon fill, or unread dot). A double-tick control marks every note read.
8. Worker opens `/worker/submit/[id]` to sign the structured receipt (ADR 008).

## Out of scope

- Open-repo CTA / paste-your-own merge SHA
- AI coding agent that implements the fix
- Marketplace / unassigned claims

## APIs

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/github/pulls/:owner/:repo/:number` | Live / fixture PR snapshot |
| POST | `/api/tasks/[id]/pr` | Save PR + SHA + notify organiser |
| GET | `/api/notifications?audience=` | Live desk inbox |

## Verification

- Spec: [../../test/features/worker-human-pr-pipeline.spec.md](../../test/features/worker-human-pr-pipeline.spec.md)
- Self-test: `npx --yes tsx lib/notifications/notifications.selftest.ts` (needs `DATABASE_URL`)
