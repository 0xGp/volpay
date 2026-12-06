# ui/screens

Mock UI routes (Next.js App Router). Data: `lib/mock/data.ts`.

| Screen | Who | Route | Shows |
|---|---|---|---|
| Landing | Anyone | `/` | Framed marketing page: graph hero backdrop, product shots (task board → ENS → Bloxchain), how it works, ENS + ParticleCS, agents. **Open app** opens join modal (developer / organiser) and stores `volpay.landing.role` |
| Agent CLI | Organiser / Worker | top-right chrome | Terminal dropdown (SquareTerminal): streams agent activity when Dev agent / payout agent is On |
| Task board | Organiser | `/organiser` | Live board (tasks, bounty, ENS, status); BoardStatusFilter keeps multi-column masonry pins per card (not a single lane); CardSkeleton while loading; merges optimistic new task |
| Worker desk | Worker | `/worker` | Stat + CardGridSkeleton until `/api/workers/me` resolves; open market + Take over + claims preview + assignments |
| Worker claims | Worker | `/worker/claims` | Table of agent/manual claims with Pending / Assigned / Declined pills |
| Worker profile | Worker | `/worker/profile` | ProfileSkeleton while agent identity loads |
| Public board | Guest | `/board` | StatRowSkeleton + CardGridSkeleton while live tasks load |
| Create task | Organiser | `/organiser/tasks/new` | **Import repo** first → form opens with **bold repo name** at the top. GitHub PR path: debounced user search opens dropdown with skeleton → avatar + name rows → exclusive ENSv2 map. **Save live task** shows Saving… then routes to `/organiser` (board skeleton + optimistic pin) |
| Proof review | Organiser | `/organiser/proofs/[id]` | Session-aware: receipt field grid + hard facts + AI + sticky debate / Approve·Reject; awaiting state when no receipt yet |
| Wallet (fund) | Organiser | `/organiser/fund` | Sidebar **Wallet**; **2 columns** — Uniswap fund \| why Bloxchain. Simulate opens blurred modal (ETH↔USDC motion) then success toast. **View payouts (allow / block)** is a button |
| Payouts | Organiser | `/organiser/payouts` | Allowed / blocked / waiting |
| ENS lookup | Organiser | `/organiser/ens` | Resolve name → address + agent records |
| Audit log | Organiser | `/organiser/audit` | Decisions timeline |
| Settings | Organiser | `/organiser/settings` | Left-aligned three-column board: theme, identity, GitHub. Payments table is a pill link |
| My tasks | Worker | `/worker` | Assigned tasks; PR-ready pins link to Submit |
| Human PR pipeline | Worker | `/worker/tasks/[id]` | Open issue → enter PR # → auto-fetch merge SHA → when SHA exists, agent saves + notifies organiser → Submit |
| Submit hub | Worker | `/worker/submit` | Sidebar **Submit**; lists ready / still-in-pipeline bounties |
| Submit proof | Worker | `/worker/submit/[id]` | Two columns: checklist \| multi-step sign proof receipt (bound → PR+SHA → sign). Check-in: paste → confirm. Submissions table + toasts |
| Settings | Worker | `/worker/settings` | Left-aligned three-column board: GitHub, ENS, wallet (USDC + Send). Payments table is a pill link |
