# app/api/github

| Route | Job |
|---|---|
| `GET /api/github/pulls/:owner/:repo/:number` | Normalized PR snapshot (fixture or live) |
| `GET /api/github/users?q=` | User search for assign (fixture or live) |

Live mode requires `GITHUB_TOKEN` in server env. See `lib/github` and research 06.
