# Test spec: proofs

Worker proof for `github_security_pr` is a **signed structured receipt**, not a URL. Reused / forged signatures fail hard facts. `signed_check_in` stays EIP-712 payload.

| ID | Given | When | Then |
|---|---|---|---|
| PROOFS-1 | Assigned `github_security_pr` task with repo/issue | Worker opens `/worker/submit/[id]` | Two columns: checklist left; multi-step receipt right (bound fields → PR+SHA → sign); **no** “Merged PR URL” input |
| PROOFS-2 | Worker completes steps with PR number + valid 40-char merge SHA | Clicks **Sign & submit** | Success toast; submissions table gains a **pending** row with signature starting with `0xmockgh` |
| PROOFS-7 | Worker opens `/worker/submit/[id]` for a task that already has a proof | Page loads | Table columns are Date, Time, Agent (`Payout agent` / `payout.volpay.eth` by the organiser), and a status pill: pending, approved, or rejected |
| PROOFS-3 | `signed_check_in` task | Worker opens `/worker/submit/[id]` | Two-step check-in: paste EIP-712 payload → confirm |
| PROOFS-8 | Worker sidebar | Opens desk | **Submit** nav item routes to `/worker/submit` |
| PROOFS-9 | Task at `pr_ready` | Worker opens `/worker/tasks/[id]` | Agent pipeline only; CTA **Open Submit** (no inline sign form) |
| PROOFS-4 | `mockProofs.tsk_02` | Inspect stored proof | `receipt` present; no bare `https://github.com/...` URL as proof |
| PROOFS-5 | Valid receipt already used to pay a task | Same binding re-checked via hard facts | **Task not paid before** fails |
| PROOFS-6 | Organiser create-task / settings | Page loads | `MOCK_CONNECTED_GITHUB` shows Connected + `0xGp/volpay` |
| PROOFS-10 | No `GITHUB_TOKEN` (fixture mode) | `GET /api/github/pulls/0xGp/volpay/42` | JSON pull snapshot with `source: "fixture"`, merged + `#12` linked |
| PROOFS-11 | Fixture mode | `verifyGithubHardFacts` for PR 42 / tsk_02 binding | All hard facts pass; `source: "fixture"` |
| PROOFS-12 | OAuth env missing | Worker clicks Connect GitHub | Mock connect + notify flush (no redirect) |
| PROOFS-13 | OAuth env set | Worker clicks Connect GitHub | Redirect to GitHub authorize → callback sets cookie → `/worker?github=connected` |
| PROOFS-14 | Create-task assign search | Organiser types a query | Dropdown filled from `GET /api/github/users` (fixture or live) |
| PROOFS-15 | Worker Sign & submit | Valid receipt posted | `POST /api/github/verify` runs; toast reports pass/hold + source |
| PROOFS-16 | Task has `agentMergeSha` and no signed receipt | Organiser opens `/organiser/proofs/[id]` | Full merge commit hash is visible, with PR number and bounty |
| PROOFS-17 | That proof desk | Organiser clicks **Pay bounty** | `POST /api/tasks/[id]/payout` records a waiting request bound to the hash; task is not marked paid |
| PROOFS-18 | Recorded PR is cancelled, deleted, or closed without a merge | Organiser opens `/organiser/proofs/[id]` | Status is rejected. No merge commit is shown. No pay button. No payout row |

## Automated selftest

```bash
npx --yes tsx lib/mock/verify-proof.selftest.ts
npx --yes tsx lib/github/github.selftest.ts
```

Expect: verify-proof + github.selftest both pass (fixture path; live needs `GITHUB_TOKEN`).
