/**
 * Runnable self-test for mock GitHub proof verification (no extra test runner dep).
 * Run: `npx --yes tsx lib/mock/verify-proof.selftest.ts`
 */

import assert from "node:assert/strict";
import {
  getTask,
  mockGithubReceiptSignature,
  mockProofs,
} from "./data";
import {
  buildSignedGithubReceipt,
  checkGithubHardFacts,
  verifyGithubProof,
  verifyGithubReceiptSignature,
} from "./verify-proof";

/**
 * Executes assert-based checks for signature + hard facts.
 * @returns number of assertions that completed
 */
export function runVerifyProofSelftest(): number {
  let n = 0;

  const task02 = getTask("tsk_02");
  assert.ok(task02, "tsk_02 exists");
  n += 1;

  const receipt = mockProofs.tsk_02.receipt;
  assert.ok(receipt, "tsk_02 has structured receipt (not URL)");
  n += 1;

  assert.equal(verifyGithubReceiptSignature(receipt), true);
  n += 1;

  const forged = { ...receipt, signature: "0xdeadbeef" };
  assert.equal(verifyGithubReceiptSignature(forged), false);
  n += 1;

  const result = verifyGithubProof(receipt, task02);
  assert.equal(result.signatureOk, true);
  assert.equal(result.allHardFactsPass, true);
  assert.ok(result.hardFacts.every((f) => f.ok));
  n += 3;

  const badUnsigned = {
    taskId: receipt.taskId,
    workerEns: receipt.workerEns,
    repo: "evil/other",
    prNumber: receipt.prNumber,
    mergeCommitSha: receipt.mergeCommitSha,
    issue: receipt.issue,
    signedAt: receipt.signedAt,
  };
  const badRepo = {
    ...badUnsigned,
    signature: mockGithubReceiptSignature(badUnsigned),
  };
  const badFacts = checkGithubHardFacts(badRepo, task02);
  assert.equal(
    badFacts.find((f) => f.label === "Repo matches task")?.ok,
    false,
  );
  n += 1;

  const paid = getTask("tsk_08");
  assert.ok(paid);
  const paidReceipt = mockProofs.tsk_08.receipt;
  assert.ok(paidReceipt);
  const paidFacts = checkGithubHardFacts(paidReceipt, paid);
  assert.equal(
    paidFacts.find((f) => f.label === "Task not paid before")?.ok,
    false,
  );
  n += 1;

  const open = getTask("tsk_06");
  assert.ok(open);
  const built = buildSignedGithubReceipt(open, {
    prNumber: 99,
    mergeCommitSha: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    signedAt: "2026-03-05T12:00:00Z",
  });
  assert.equal(built.taskId, "tsk_06");
  assert.equal(verifyGithubReceiptSignature(built), true);
  n += 2;

  return n;
}

const count = runVerifyProofSelftest();
// eslint-disable-next-line no-console -- selftest report
console.log(`VERIFIED: verify-proof.selftest passed (${count} checks)`);
