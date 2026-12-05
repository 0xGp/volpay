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

## Automated selftest

```bash
npx --yes tsx lib/mock/verify-proof.selftest.ts
npx --yes tsx lib/github/github.selftest.ts
```

Expect: verify-proof + github.selftest both pass (fixture path; live needs `GITHUB_TOKEN`).
