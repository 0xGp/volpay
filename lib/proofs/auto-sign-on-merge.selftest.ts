/**
 * Pure-ish checks for auto-sign skip rules (no DB required for these asserts).
 * Run: npx --yes tsx lib/proofs/auto-sign-on-merge.selftest.ts
 */
import { mockGithubReceiptSignature } from "@/lib/mock/data";
import { buildSignedGithubReceipt } from "@/lib/mock/verify-proof";
import { mockTasks } from "@/lib/mock/data";

let failed = 0;

function check(label: string, ok: boolean): void {
  if (!ok) {
    failed += 1;
    console.error("FAIL", label);
  } else {
    console.log("ok", label);
  }
}

const task = mockTasks.find((t) => t.proofType === "github_security_pr" && t.workerEns);
if (!task) {
  console.error("no github fixture task");
  process.exit(1);
}

const receipt = buildSignedGithubReceipt(task, {
  prNumber: task.agentPrNumber ?? 1,
  mergeCommitSha: (task.agentMergeSha ?? "a".repeat(40)).toLowerCase(),
  signedAt: "2026-12-06T12:00:00.000Z",
});

check("receipt has signature", Boolean(receipt.signature?.startsWith("0x")));
check(
  "signature binds fields",
  receipt.signature ===
    mockGithubReceiptSignature({
      taskId: receipt.taskId,
      workerEns: receipt.workerEns,
      repo: receipt.repo,
      prNumber: receipt.prNumber,
      mergeCommitSha: receipt.mergeCommitSha,
      issue: receipt.issue,
      signedAt: receipt.signedAt,
    }),
);
check("sha is 40 hex", /^[0-9a-f]{40}$/.test(receipt.mergeCommitSha));

if (failed > 0) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("auto-sign-on-merge.selftest: all ok");
