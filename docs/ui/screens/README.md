# ui/screens

Mock UI routes (Next.js App Router). Data: `lib/mock/data.ts`.

| Screen | Who | Route | Shows |
|---|---|---|---|
| Landing | Anyone | `/` | Role chooser Organiser / Worker |
| Task board | Organiser | `/organiser` | Tasks, bounty, proof type, worker ENS, status |
| Create task | Organiser | `/organiser/tasks/new` | Title, checklist, proof type, bounty, worker ENS, mock GitHub connect, repo/issue |
| Proof review | Organiser | `/organiser/proofs/[id]` | Receipt or check-in payload, fact checks, AI verdict, Approve / Reject |
| Wallet (fund) | Organiser | `/organiser/fund` | Sidebar **Wallet**. Two columns: Uniswap fund and Bloxchain destination. **View payouts (allow / block)** is a button |
| Payouts | Organiser | `/organiser/payouts` | Allowed / blocked / waiting |
| ENS lookup | Organiser | `/organiser/ens` | Resolve name → address + agent records |
| Audit log | Organiser | `/organiser/audit` | Decisions timeline |
| Settings | Organiser | `/organiser/settings` | Left-aligned three-column board: theme, identity, GitHub. Payments table is a pill link |
| My tasks | Worker | `/worker` | Assigned tasks |
| Submit proof | Worker | `/worker/tasks/[id]` | Checklist + check-in or signed GitHub receipt. Submissions are a table (date, time, organiser subagent, status pill). Errors and success slide in from the top left |
| Settings | Worker | `/worker/settings` | Left-aligned three-column board: GitHub, ENS, wallet. Payments table is a pill link |
