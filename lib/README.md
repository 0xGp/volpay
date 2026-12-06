# lib/

Domain logic for the Next.js app. One folder per domain. Route handlers and server actions in `app/` call into these modules.

Each domain folder will later hold (no code yet): schema types, queries (Drizzle), and functions with doc comments.

| Folder | Job |
|---|---|
| [tasks/](tasks/README.md) | Market list/create/assign tasks, checklists, bounties, tags |
| [claims/](claims/README.md) | Market claims + agent Take over |
| [market/](market/README.md) | Free-typed tags + rules match |
| [proofs/](proofs/README.md) | Receive proof submissions, store hash |
| [github/](github/README.md) | GitHub REST (fixture or live PAT): PR snapshot, user search, hard facts |
| [verification/](verification/README.md) | Hard fact checks + AI verdict + decision |
| [payouts/](payouts/README.md) | Payout state machine, signed requests, tx status |
| [swaps/](swaps/README.md) | Uniswap treasury fund (convert into payout token; not payee selection) |
| [workers/](workers/README.md) | Workers and their ENS names / payout addresses |
| [organisers/](organisers/README.md) | Organisers / DAOs and their Bloxchain account |
| [agents/](agents/README.md) | Agent registry (which agent did what) |
| [audit-log/](audit-log/README.md) | Append-only log of decisions and tx results |
| [health/](health/README.md) | Health checks |
| [observability/](observability/README.md) | Logging and metrics, no secrets |
| [theme/](theme/README.md) | Light-mode lock (no dark theme) |
