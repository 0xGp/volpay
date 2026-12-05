# Test spec: proofs

Worker proof for `github_security_pr` is a **signed structured receipt**, not a URL. Reused / forged signatures fail hard facts. `signed_check_in` stays EIP-712 payload.

| ID | Given | When | Then |
|---|---|---|---|
| PROOFS-1 | Assigned `github_security_pr` task with repo/issue | Worker opens `/worker/tasks/[id]` | Form shows receipt fields (taskId, workerEns, repo, issue, PR number, merge SHA); **no** “Merged PR URL” input |
| PROOFS-2 | Worker fills PR number + valid 40-char merge SHA | Clicks **Sign & submit (mock)** | A success toast slides in from the top left, and the submissions table gains a row with status **pending** and a signature starting with `0xmockgh` |
| PROOFS-7 | Worker opens `/worker/tasks/[id]` for a task that already has a proof | Page loads | Table columns are Date, Time, Agent (`Payout agent` / `payout.volpay.eth` by the organiser), and a status pill: pending, approved, or rejected |
| PROOFS-3 | `signed_check_in` task | Worker opens submit form | EIP-712 check-in payload field remains |
| PROOFS-4 | `mockProofs.tsk_02` | Inspect stored proof | `receipt` present; no bare `https://github.com/...` URL as proof |
| PROOFS-5 | Valid receipt already used to pay a task | Same binding re-checked via hard facts | **Task not paid before** fails |
| PROOFS-6 | Organiser create-task / settings | Page loads | `MOCK_CONNECTED_GITHUB` shows Connected + `0xGp/volpay` |

## Automated selftest

```bash
npx --yes tsx lib/mock/verify-proof.selftest.ts
```

Expect: `VERIFIED: verify-proof.selftest passed (N checks)`.
