/**
 * Mock hard-fact + signature verification for digital GitHub proof receipts.
 * Pure functions over fixtures — no live GitHub API (SCOPE cut list #2).
 */

import {
  findGithubPrFixture,
  getTask,
  mockEns,
  mockEnsGithubLogins,
  mockGithubPrFixtures,
  mockGithubReceiptSignature,
  mockTasks,
  type MockGithubProofReceipt,
  type MockGithubPrFixture,
  type MockTask,
} from "@/lib/mock/data";

export interface HardFactResult {
  label: string;
  ok: boolean;
}

export interface GithubProofVerifyResult {
  signatureOk: boolean;
  hardFacts: HardFactResult[];
  allHardFactsPass: boolean;
}

/**
 * Verifies the mock EIP-712-ish signature on a GitHub proof receipt.
 * Passes only when `signature` matches `mockGithubReceiptSignature` for the same fields.
 * @param receipt - structured signed receipt
 * @returns true when signature binds the receipt fields
 */
export function verifyGithubReceiptSignature(
  receipt: MockGithubProofReceipt,
): boolean {
  const { signature, ...fields } = receipt;
  if (!signature || !signature.startsWith("0x")) return false;
  return signature === mockGithubReceiptSignature(fields);
}

/**
 * Resolves whether a worker ENS appears in the mock ENS directory.
 * @param workerEns - ENS name claimed on the receipt
 * @returns true when a mock ENS record exists
 */
export function workerEnsResolves(workerEns: string): boolean {
  return mockEns.some((r) => r.name === workerEns);
}

/**
 * Returns whether the task has already been paid (blocks double pay).
 * @param task - assigned task
 * @returns true when status is paid
 */
export function taskAlreadyPaid(task: MockTask): boolean {
  return task.status === "paid";
}

/**
 * Runs hard-fact checks for a GitHub security-PR receipt against a task + fixtures.
 * Does not include the worker signature check — call `verifyGithubReceiptSignature` separately
 * or use `verifyGithubProof`.
 * @param receipt - submitted receipt fields
 * @param task - task the proof claims to close
 * @param options - optional fixture overrides
 * @returns ordered hard-fact pills (label + ok)
 */
export function checkGithubHardFacts(
  receipt: MockGithubProofReceipt,
  task: MockTask,
  options?: {
    fixtures?: MockGithubPrFixture[];
    ensGithubLogins?: Record<string, string>;
  },
): HardFactResult[] {
  const fixtures = options?.fixtures ?? mockGithubPrFixtures;
  const ensGithubLogins = options?.ensGithubLogins ?? mockEnsGithubLogins;
  const fixture =
    fixtures === mockGithubPrFixtures
      ? findGithubPrFixture(receipt.repo, receipt.prNumber)
      : fixtures.find(
          (f) => f.repo === receipt.repo && f.prNumber === receipt.prNumber,
        );
  const expectedLogin = ensGithubLogins[receipt.workerEns];

  const facts: HardFactResult[] = [
    {
      label: "PR merged",
      ok: Boolean(fixture?.merged),
    },
    {
      label: "Repo matches task",
      ok: Boolean(task.repo) && receipt.repo === task.repo,
    },
    {
      label: "Issue binding matches",
      ok:
        Boolean(task.issue) &&
        receipt.issue === task.issue &&
        Boolean(fixture?.linkedIssues.includes(receipt.issue)),
    },
    {
      label: "Merge commit matches",
      ok:
        Boolean(fixture) &&
        receipt.mergeCommitSha === fixture?.mergeCommitSha &&
        /^[0-9a-f]{40}$/i.test(receipt.mergeCommitSha),
    },
    {
      label: "Worker ENS resolves",
      ok:
        receipt.workerEns === task.workerEns && workerEnsResolves(receipt.workerEns),
    },
    {
      label: "Task not paid before",
      ok: !taskAlreadyPaid(task),
    },
    {
      label: "PR author matches ENS GitHub",
      ok:
        Boolean(expectedLogin) &&
        Boolean(fixture) &&
        fixture?.authorLogin === expectedLogin,
    },
  ];

  return facts;
}

/**
 * Full mock verify path for `github_security_pr`: signature then hard facts.
 * @param receipt - signed structured receipt
 * @param task - assigned task (must match receipt.taskId)
 * @returns signature flag, hard-fact list (signature first), and aggregate pass
 * @throws Error when receipt.taskId does not match task.id
 */
export function verifyGithubProof(
  receipt: MockGithubProofReceipt,
  task: MockTask,
): GithubProofVerifyResult {
  if (receipt.taskId !== task.id) {
    throw new Error(
      `Receipt taskId ${receipt.taskId} does not match task ${task.id}`,
    );
  }

  const signatureOk = verifyGithubReceiptSignature(receipt);
  const hardFacts: HardFactResult[] = [
    { label: "Worker signature valid", ok: signatureOk },
    ...checkGithubHardFacts(receipt, task),
  ];
  const allHardFactsPass = hardFacts.every((f) => f.ok);

  return { signatureOk, hardFacts, allHardFactsPass };
}

/**
 * Convenience: verify a stored mock proof receipt for a task id.
 * @param taskId - task key in mockTasks / mockProofs
 * @param receipt - receipt to verify
 * @returns verify result, or undefined when task missing
 */
export function verifyGithubProofForTaskId(
  taskId: string,
  receipt: MockGithubProofReceipt,
): GithubProofVerifyResult | undefined {
  const task = getTask(taskId);
  if (!task) return undefined;
  return verifyGithubProof(receipt, task);
}

/**
 * Builds a signed mock receipt for demo submit (worker "Sign & submit").
 * Prefills repo/issue/worker from the task; caller supplies PR + merge SHA.
 * @param task - assigned github_security_pr task
 * @param fields - prNumber, mergeCommitSha, optional signedAt override
 * @returns complete receipt including mock signature
 * @throws Error when task is not github_security_pr or missing repo/issue
 */
export function buildSignedGithubReceipt(
  task: MockTask,
  fields: {
    prNumber: number;
    mergeCommitSha: string;
    signedAt?: string;
  },
): MockGithubProofReceipt {
  if (task.proofType !== "github_security_pr") {
    throw new Error("buildSignedGithubReceipt requires github_security_pr task");
  }
  if (!task.repo || !task.issue) {
    throw new Error("Task missing repo/issue binding");
  }
  if (!task.workerEns?.trim()) {
    throw new Error("Task is not assigned — missing workerEns");
  }

  const base = {
    taskId: task.id,
    workerEns: task.workerEns,
    repo: task.repo,
    prNumber: fields.prNumber,
    mergeCommitSha: fields.mergeCommitSha,
    issue: task.issue,
    signedAt: fields.signedAt ?? new Date().toISOString(),
  };

  return {
    ...base,
    signature: mockGithubReceiptSignature(base),
  };
}

/**
 * Returns every github_security_pr task id that currently has a stored receipt
 * (useful for demo smoke checks).
 * @returns task ids with receipts in mockProofs (caller supplies proofs map)
 */
export function listGithubTasksWithProofs(
  proofs: Record<string, { receipt?: MockGithubProofReceipt }>,
): string[] {
  return mockTasks
    .filter((t) => t.proofType === "github_security_pr" && proofs[t.id]?.receipt)
    .map((t) => t.id);
}
