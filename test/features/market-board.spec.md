# Spec: Market board

## Cases

1. Create task without assignee + 1–3 tags → `marketStatus=listed`, `workerEns` null.
2. Worker sets skill tags → Take over claims only overlapping listings (rules).
3. Manual claim still works; organiser accepts → `workerEns` set, siblings rejected.
4. Assigned task watch-prs returns PRs by worker login when `GITHUB_TOKEN` live.
5. Payout still refused until assigned ENS + signed receipt (money KEEP).
6. More than 3 tags are capped; unknown tags dropped.
7. Agent cannot claim when 2 unresolved open or 2 pickups today — 409 + capacity state on `/api/workers/me`.
7b. Profile **Dev agent** Off (default) — Take over returns 409 `Turn the dev agent on from Profile`. On allows tag-match claims.
8. Organiser / public board status filter shows Claims, Open, Working, Submitted, Review, Paid (and All) with counts.
9. Worker `/worker` connected: open `listed` market rows from `/api/workers/me.market` render with **Claim listing** (not only assigned `tasks`).
