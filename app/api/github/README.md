# app/api/github

| Route | Job |
|---|---|
| `GET /api/github/pulls/:owner/:repo/:number` | Normalized PR snapshot (fixture or live) |
| `GET /api/github/users?q=` | User search for assign (fixture or live) |
| `POST /api/github/verify` | Signature + hard facts (fixture or live PAT) |
| `GET/DELETE /api/github/me` | Connect session + mode flags |
| `GET /api/github/oauth/start?role=` | Begin OAuth (503 if not configured) |
| `GET /api/github/callback` | OAuth code exchange → cookie → desk redirect |
| `GET /api/github/repos` | Organiser live repo list (OAuth token) or fixture fallback |

Live hard facts: `GITHUB_TOKEN`. Live Connect: `GITHUB_OAUTH_CLIENT_ID` + `SECRET` + `REDIRECT_URI`. Organiser OAuth includes `repo` scope to list/import their repos. See research 06.
