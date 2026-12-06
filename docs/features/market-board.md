# Feature: Market board (list → claim → assign)

**Status:** Implemented (hackathon MVP)  
**ADR:** [010-marketplace-matching.md](../decisions/010-marketplace-matching.md)

## What it does

The organiser/public **task board is the market board**. Organisers list bounties without a required assignee. Workers (with an agent profile: skills, portfolio, description) claim interest. Organiser accepts a claim → exclusive GitHub↔ENSv2 assign. After assign, the worker agent polls GitHub for PRs by the worker login. Money rules unchanged: signed receipt → hard facts → AI checklist → Bloxchain.

## Surfaces

| Surface | Behaviour |
|---|---|
| `/organiser/tasks/new` | List on market (assignee optional) |
| `/organiser` | Market board + claim inbox (Assign / Decline) |
| `/worker` | Open market + claim interest + assignments |
| `/worker/settings` | Agent profile fields |
| `/worker/tasks/[id]` | Agent PR watch poll + human PR # fallback |
| `/board` | Read-only live market |

## APIs

- `POST /api/tasks` — list (no assignee) or direct assign
- `GET /api/tasks?market=listed`
- `POST /api/tasks/[id]/claims`
- `GET /api/claims` · `POST /api/claims/[id]/accept` · `reject`
- `GET /api/tasks/[id]/watch-prs`
- `PATCH /api/workers/me` — agent profile

## Verification

- `npx --yes tsx lib/claims/claims.selftest.ts`
- `npx --yes tsx lib/tasks/tasks.selftest.ts`
