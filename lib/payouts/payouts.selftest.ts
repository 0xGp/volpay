/**
 * Self-test for the payout agent decision (no database, no chain).
 * Run: npx --yes tsx lib/payouts/payouts.selftest.ts
 */
import { classifyPullLife } from "@/lib/github/pull-life";
import { decideAgentPayout, normaliseMergeSha, reviewMergeSha } from "./decide";

const SHA = "c358f72cdba9dd872a982fe833587978ae19d102";
let passed = 0;
let failed = 0;

/**
 * Records one assertion.
 * Inputs: label and whether it held. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

const base = {
  taskStatus: "open" as const,
  proofType: "github_security_pr" as const,
  receiptMergeSha: null as string | null,
  recordedMergeSha: SHA,
  hardFactsOk: true,
  hasProof: false,
  aiVerdict: null,
  payeeIsEns: true,
  chainReady: false,
  alreadySettled: false,
  amountUsd: 10,
  pullLife: "merged" as const,
  organiserEns: "ada.eth",
  organiserAvailableUsd: 10,
};

const queued = decideAgentPayout(base);
check(
  "recorded merge SHA queues a request and does not mark paid",
  queued.outcome === "queue" &&
    queued.badge === "waiting" &&
    queued.taskStatus === "reviewing" &&
    queued.mergeCommitSha === SHA &&
    queued.reason.includes(SHA) &&
    queued.reason.includes("not marked paid"),
);

const signed = decideAgentPayout({
  ...base,
  taskStatus: "reviewing",
  hasProof: true,
  receiptMergeSha: SHA,
  aiVerdict: "unsure",
});
check(
  "signed receipt with the same SHA still queues",
  signed.outcome === "queue" && signed.mergeCommitSha === SHA,
);

const mismatch = decideAgentPayout({
  ...base,
  receiptMergeSha: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
});
check(
  "receipt SHA that differs from the recorded PR is refused",
  mismatch.outcome === "refuse",
);

const missing = decideAgentPayout({ ...base, recordedMergeSha: null });
check("github proof with no merge SHA is refused", missing.outcome === "refuse");

const paid = decideAgentPayout({ ...base, taskStatus: "paid" });
check("already paid task is refused", paid.outcome === "refuse");

const facts = decideAgentPayout({
  ...base,
  hasProof: true,
  hardFactsOk: false,
  aiVerdict: "pass",
  receiptMergeSha: SHA,
});
check("failed hard facts are refused", facts.outcome === "refuse");

const aiFail = decideAgentPayout({
  ...base,
  hasProof: true,
  aiVerdict: "fail",
  receiptMergeSha: SHA,
});
check(
  "AI fail does not refuse when hard facts pass",
  aiFail.outcome === "queue",
);

const raw = decideAgentPayout({ ...base, payeeIsEns: false });
check(
  "raw address payee is blocked",
  raw.outcome === "block" && raw.badge === "blocked" && raw.taskStatus === "blocked",
);

check("normalise rejects a short SHA", normaliseMergeSha("abc") === null);
check(
  "review prefers the receipt SHA",
  reviewMergeSha({
    receiptMergeSha: SHA,
    recordedMergeSha: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  }) === SHA,
);
check(
  "review falls back to the recorded SHA",
  reviewMergeSha({ recordedMergeSha: SHA.toUpperCase() }) === SHA,
);

const closed = decideAgentPayout({ ...base, pullLife: "rejected" });
check(
  "cancelled or deleted pull request is not paid",
  closed.outcome === "refuse" && closed.error.toLowerCase().includes("no payment"),
);

const open = decideAgentPayout({ ...base, pullLife: "open" });
check(
  "open pull request has no merge payment",
  open.outcome === "refuse" && open.error.includes("No merge commit"),
);

const unconfirmed = decideAgentPayout({ ...base, pullLife: null });
check(
  "unconfirmed merge is not paid",
  unconfirmed.outcome === "refuse",
);

check("merged pull is payable life", classifyPullLife({ found: true, merged: true, state: "closed" }) === "merged");
check(
  "closed unmerged pull is rejected",
  classifyPullLife({ found: true, merged: false, state: "closed" }) === "rejected",
);
check("deleted pull is rejected", classifyPullLife({ found: false }) === "rejected");
check("open pull is not rejected", classifyPullLife({ found: true, merged: false, state: "open" }) === "open");

const unfunded = decideAgentPayout({ ...base, organiserAvailableUsd: 9 });
check(
  "another organiser's money is not used when this fund is short",
  unfunded.outcome === "refuse" && unfunded.error.includes("not used"),
);

const untied = decideAgentPayout({ ...base, organiserEns: null });
check("a bounty with no organiser fund is refused", untied.outcome === "refuse");

const covered = decideAgentPayout(base);
check(
  "a covered bounty names only that organiser",
  covered.outcome === "queue" && covered.reason.includes("ada.eth"),
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
