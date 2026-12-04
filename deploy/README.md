# deploy/

The live demo is one Next.js app on **Vercel** (ADR 001). The ENS prize needs a working live demo link.

Planned:

- Vercel project pointed at this repo (root is the Next.js app).
- `DATABASE_URL` and other secrets in Vercel project env (never in git).
- Postgres: Vercel Postgres or Neon (choose at deploy time).
