# deploy/

The live demo is one Next.js app on **Vercel** (ADR 001). The ENS prize needs a working live demo link.

- Production: [https://volpay-one.vercel.app](https://volpay-one.vercel.app). Vercel project `gpx77344-6823s-projects/volpay` (framework Next.js, Node 22).
- `DATABASE_URL` and other secrets live in the Vercel project env, never in git.
- Postgres is on the VPS `2.24.129.141`, database `volpay`, SSL only. Other databases on that server stay local.
- Next.js must stay on a patched 15.1 release (`15.1.11` or later). Vercel blocks `15.1.0` (CVE-2025-66478).
- GitHub OAuth callback for production: `https://volpay-one.vercel.app/api/github/callback`. Add that URL on the GitHub OAuth app as well.
