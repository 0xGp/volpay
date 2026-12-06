# Feature: Market board (list → claim → assign)

**Status:** Implemented (hackathon MVP)  
**ADR:** [010-marketplace-matching.md](../decisions/010-marketplace-matching.md)

## What it does

The organiser/public **task board is the market board**. Organisers list bounties with up to **3 free-typed tags** (type → chip). Workers set matching skill tags, then **Take over** — the agent claims listings with tag overlap (**rules-based, no LLM**). Manual claim still works. Organiser accepts a claim → exclusive GitHub↔ENSv2 assign. After assign, the worker agent polls GitHub for PRs. Money rules unchanged: signed receipt → hard facts → AI checklist → Bloxchain.

## Surfaces

| Surface | Behaviour |
|---|---|
| `/organiser/tasks/new` | List on market + up to 3 tags (assignee optional) |
| `/organiser` | Market board + claim inbox (Assign / Decline); status filter chips (All / Claims / Open / Working / Submitted / Review / Paid) — filtered view keeps multi-column masonry pins |
| `/worker` | Open market cards + Take over (tag match) + claims preview + assignments. When **Dev agent** is On, cards stay visible; tags and **Claim listing** are hidden (agent claims via Take over) |
| `/worker/claims` | Claims table with **Pending** / **Assigned** / **Declined** pills (agent + manual claims) |
| `/worker/profile` | Profile tab: view/edit agent, **Dev agent** On/Off, **Start agent**; post-connect blurred modal sets tags |
| `/worker/settings` | GitHub and payout wallet (agent profile is on `/worker/profile` only). Light mode only |
| `/worker/tasks/[id]` | Agent PR watch poll + human PR # fallback |
| `/board` | Read-only live market + same status filter chips |

## Tags

Free-typed (type + Enter → chip), max **3** per task or worker. Normalized to lowercase slugs for exact overlap match. Suggestions are optional hints only (`lib/market/tags.ts`).

## Agent capacity (error control)

Worker agent may pick up at most **2 issues per UTC day**, and may hold at most **2 unresolved** issues (pending claim or assigned work not paid/rejected). If either cap is hit, claim / Take over returns **409** with a clear error (`AGENT_DAILY_LIMIT` / unresolved-full message). Capacity is exposed on `GET /api/workers/me` as `capacity` (`lib/claims/capacity.ts`).

## APIs

- `POST /api/tasks` — list (tags required if open) or direct assign
- `GET /api/tasks?market=listed`
- `POST /api/tasks/[id]/claims`
- `POST /api/workers/me/takeover` — agent claims tag matches
- `GET /api/claims` · `POST /api/claims/[id]/accept` · `reject`
- `GET /api/tasks/[id]/watch-prs`
- `PATCH /api/workers/me` — skill tags + profile

## Verification

- `npx --yes tsx lib/claims/claims.selftest.ts`
- `npx --yes tsx lib/tasks/tasks.selftest.ts`
