# Test spec: tasks

Creating a task requires checklist, proof type, bounty and worker ENSv2 name.

| ID | Given | When | Then |
|---|---|---|---|
| TASKS-1 | Create-task with no imported repo | Organiser opens `/organiser/tasks/new` | **Import repository** is required; create form is locked until import succeeds and shows the repo name |
| TASKS-1b | Organiser imports `0xGp/volpay` | Import succeeds | Success state shows repo name; create-task form unlocks |
| TASKS-1c | GitHub PR proof + imported repo | Organiser searches GitHub users and picks a row | Dropdown shows avatar left + name; selection maps exclusive `pay → *.volpay.eth`; save toasts notify-now or notify-on-connect |
| TASKS-1f | Selected payee `godspowerufot.volpay.eth` already resolves on Sepolia | Assignee is picked | Chip shows **On-chain · active** with addr; no resolver write; **Resolve on-chain** hidden |
| TASKS-1d | Organiser clicks **Save live task** | Issue (if needed) + task POST succeed | Button shows Saving…; then navigates to `/organiser` |
| TASKS-1e | Board after create | `/organiser` loads with stashed optimistic task | Skeleton KPIs + pins while `/api/tasks` reloads; new task appears in To do when live confirms |
| TASKS-2 | A proof type selector is shown in the create-task UI | The organiser switches between `signed_check_in` and `github_security_pr` | The selected chip becomes active and only the relevant fields remain visible |
| TASKS-3 | Organiser and worker dashboards list the same task statuses | A user scans cards, chips and rows across both views | Status pills, chips, and bordered rows use one consistent flat design system |
| TASKS-4 | Guest opens `/board` | They view the public board | They see three KPI cards + tasks with GitHub avatars and bounties; no claim/bid |
| TASKS-5 | Home role chooser | User lands on `/` | Three views offered: Public, Organiser, Worker |
| TASKS-6 | Worker desk as `tunde-dev.volpay.eth` | GitHub connected and a bounty is assigned | Bell shows assignment; task offers Start agent → PR ready → Sign proof SHA |
| TASKS-6b | Organiser assigns `@tunde-dev` while worker GitHub is disconnected | Worker clicks **Connect GitHub** on `/worker` or settings | Pending assignment(s) flush to the bell; new task appears on desk / submit / board |
| TASKS-6c | Worker finishes Connect | GitHub OAuth returns into modal | Next step is **Connect wallet** → Save payout wallet; address stored in DB + localStorage |
| TASKS-6d | Worker already linked payout | Opens Connect again | Modal lands on **done** / desk shows **Payout wallet saved** — no wallet re-prompt |
| TASKS-7 | Navbar avatar | Worker clicks avatar | Wallet popover shows USDC mark, balance, **Send** control, ENSv2 payee, GitHub profile. The page behind blurs. Moving onto the blur or clicking it closes the popover and the page is sharp again |
| TASKS-14 | Organiser opens the top-right profile | The identity panel is open | **Open Wallet** and **Log out** sit side by side in two columns, not stacked |
| TASKS-15 | Worker opens the top-right profile | Wallet panel is open with a linked payout address | Live address + ETH (+ token) show; **Open wallet** \| **Log out** in one two-column row; no Payments received button |
| TASKS-12 | Worker wallet Send | Worker enters amount + ENS and confirms Send | Balance decreases (mock); success feedback; over-balance or empty fields show an error |
| TASKS-12 | Notification bell | Worker or organiser opens notifications | The list is padded, the page behind blurs, and the panel pops out. Unread rows stay highlighted. Read rows stay plain white with no tint, icon fill, or unread dot. The double-tick marks every note read and clears the blue highlight. Moving onto the blur closes it |
| TASKS-8 | Worker opens `/worker/payouts` | They view payments received | Table lists rows for their ENSv2 with allow/wait/block |
| TASKS-9 | Organiser / worker / public dashboards | Page loads | Exactly three StatCards in one responsive row |
| TASKS-11 | Organiser, worker, and public dashboards | Viewport is `lg` or wider | Content under the KPI row is a masonry board (`data-layout="masonry"`, three columns). Organiser mixes review pins and status lanes. Worker mixes a profile pin, a wallet pin, and bounty pins. Public board packs status lanes |
| TASKS-10 | Organiser opens proof with AI unsure | Validation debate panel renders | Gate held; hard facts + AI listed; approve still available for debate |
| TASKS-13 | A button uses a black fill (`btn-primary`, selected theme pill, or active chip) | The control renders in light or dark | The label is white (`#FFFFFF`) on `#1C1C1C` |

Self-tests: `lib/mock/worker-flow.selftest.ts`, `lib/mock/ens-profile.selftest.ts`, `lib/mock/session-store.selftest.ts`
