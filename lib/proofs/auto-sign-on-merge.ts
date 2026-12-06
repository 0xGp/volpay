/**
 * Worker (dev) agent: when GitHub reports a merge, auto-build + store the
 * signed structured receipt so both desks see proof without a manual Sign click.
 */
import { setAgentModes } from "@/lib/agents/modes";
import { verifyGithubHardFacts } from "@/lib/github/hard-facts";
import type { MockGithubProofReceipt, MockProof, MockTask } from "@/lib/mock/data";
import { buildSignedGithubReceipt } from "@/lib/mock/verify-proof";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { getLiveProof, submitLiveProof } from "@/lib/proofs/proofs";
import { getLiveTask } from "@/lib/tasks/tasks";

export type AutoSignOnMergeResult =
  | { status: "skipped"; reason: string; proof: MockProof | null; task: MockTask | null }
  | { status: "signed"; proof: MockProof; task: MockTask; allHardFactsPass: boolean };

/**
 * Auto-signs and persists a GitHub proof receipt for a merged PR.
 * Idempotent when the same merge SHA is already on file.
 * Inputs: task id + PR number + merge SHA. Output: signed | skipped.
 * Errors: throws when the task cannot be loaded or bindings are missing.
 */
export async function autoSignGithubProofOnMerge(input: {
  taskId: string;
  prNumber: number;
  mergeCommitSha: string;
  /** Who triggered the sign (for notification copy). */
  source?: "watch" | "manual_pr";
}): Promise<AutoSignOnMergeResult> {
  const taskId = input.taskId.trim();
  const mergeCommitSha = input.mergeCommitSha.trim().toLowerCase();
  const prNumber = input.prNumber;
  const source = input.source ?? "watch";

  if (!taskId || !Number.isInteger(prNumber) || prNumber < 1) {
    return {
      status: "skipped",
      reason: "Missing task or PR number",
      proof: null,
      task: null,
    };
  }
  if (!/^[0-9a-f]{40}$/.test(mergeCommitSha)) {
    return {
      status: "skipped",
      reason: "Merge commit SHA must be 40 hex characters",
      proof: null,
      task: null,
    };
  }

  const task = await getLiveTask(taskId);
  if (!task) {
    return { status: "skipped", reason: "Task not found", proof: null, task: null };
  }
  if (task.proofType !== "github_security_pr") {
    return {
      status: "skipped",
      reason: "Not a GitHub security PR bounty",
      proof: null,
      task,
    };
  }
  if (!task.workerEns?.trim() || !task.repo || !task.issue) {
    return {
      status: "skipped",
      reason: "Task missing ENS / repo / issue binding",
      proof: null,
      task,
    };
  }
  if (task.status === "paid") {
    return {
      status: "skipped",
      reason: "Task already paid",
      proof: await getLiveProof(taskId),
      task,
    };
  }

  const existing = await getLiveProof(taskId);
  const existingSha = existing?.receipt?.mergeCommitSha?.trim().toLowerCase() ?? "";
  if (existing?.receipt && existingSha === mergeCommitSha) {
    return {
      status: "skipped",
      reason: "Receipt already on file for this merge",
      proof: existing,
      task,
    };
  }

  const receipt: MockGithubProofReceipt = buildSignedGithubReceipt(task, {
    prNumber,
    mergeCommitSha,
    signedAt: new Date().toISOString(),
  });

  const verify = await verifyGithubHardFacts(receipt, {
    id: task.id,
    repo: task.repo,
    issue: task.issue,
    workerEns: task.workerEns,
    status: task.status,
  });

  const allHardFactsPass = verify.allHardFactsPass;
  const aiVerdict = allHardFactsPass ? "pass" : "fail";
  const aiReasons = allHardFactsPass
    ? [
        "Dev agent signed structured receipt after merge",
        "Hard facts passed on live / fixture GitHub snapshot",
        "Checklist cleared for payout agent review",
      ]
    : [
        ...verify.hardFacts.filter((f) => !f.ok).map((f) => `Hard fact held: ${f.label}`),
        "Dev agent stored receipt; fix bindings before payout",
      ];

  const proof = await submitLiveProof({
    taskId,
    proofType: "github_security_pr",
    receipt,
    hardFacts: verify.hardFacts,
    aiVerdict,
    aiReasons,
    submittedAt: receipt.signedAt,
  });

  const refreshed = (await getLiveTask(taskId)) ?? task;

  try {
    await setAgentModes({ payoutAgentOn: true, particleGuardOn: true });
  } catch {
    /* best-effort wake */
  }

  const short = mergeCommitSha.slice(0, 8);
  const how =
    source === "manual_pr" ? "Worker recorded merge" : "Dev agent watched merge";
  try {
    await createDeskNotification({
      audience: "organiser",
      kind: "proof",
      title: "Signed receipt on file",
      body: `${how} · “${task.title}” · PR #${prNumber} · ${short}… · verdict ${aiVerdict}`,
      taskId,
    });
    await createDeskNotification({
      audience: "organiser",
      kind: "agent",
      title: "Payout agent woken",
      body: `Reviewing signed receipt on “${task.title}”`,
      taskId,
    });
    await createDeskNotification({
      audience: "worker",
      kind: "proof",
      title: "Receipt signed by Dev agent",
      body: `PR #${prNumber} · ${short}… · organiser desk has the receipt · verdict ${aiVerdict}`,
      taskId,
    });
  } catch {
    /* notify best-effort */
  }

  return { status: "signed", proof, task: refreshed, allHardFactsPass };
}
