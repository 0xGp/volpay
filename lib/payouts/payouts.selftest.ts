/**
 * Self-test for the payout agent decision (no database, no chain).
 * Run: npx --yes tsx lib/payouts/payouts.selftest.ts
 */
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
check("failed AI checklist is refused", aiFail.outcome === "refuse");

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

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
