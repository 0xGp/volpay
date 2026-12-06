/**
 * Payout agent requests stored in Postgres.
 * A request stays waiting until a Bloxchain tx is confirmed. This module never invents a tx hash.
 */
import { desc, eq } from "drizzle-orm";
import { payouts, type PayoutRow } from "@/db/schema";
import { db } from "@/lib/db";
import { getPullSnapshot, readPullLife, type PullLife } from "@/lib/github";
import type { MockPayout, MockTask } from "@/lib/mock/data";
import { setAgentModes } from "@/lib/agents/modes";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { getLiveProof } from "@/lib/proofs/proofs";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";
import { decideAgentPayout, type AgentPayoutDecision } from "@/lib/payouts/decide";
import { notificationBodyWithTx } from "@/lib/wallet/tx-link";

/**
 * True when the governed account, agent signer, and Sepolia RPC are all set.
 * Inputs: process env. Output: boolean. Errors: none. Never logs secret values.
 */
export function isBloxchainReady(): boolean {
  return Boolean(
    process.env.BLOXCHAIN_ACCOUNT_ADDRESS?.trim() &&
      process.env.BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY?.trim() &&
      process.env.SEPOLIA_RPC_URL?.trim(),
  );
}

/**
 * Maps a payout row into the UI payout shape.
 * Inputs: database row. Output: MockPayout. Errors: none.
 */
export function payoutRowToMock(row: PayoutRow): MockPayout {
  const badge = row.badge === "allowed" || row.badge === "blocked" || row.badge === "waiting"
    ? row.badge
    : "waiting";
  return {
    id: row.id,
    taskId: row.taskId,
    workerEns: row.workerEns,
    amountUsd: row.amountUsd,
    badge,
    txHash: row.txHash ?? undefined,
    reason: row.reason ?? undefined,
    mergeCommitSha: row.mergeCommitSha ?? undefined,
  };
}

/**
 * Loads the payout request for one task, if the agent has already recorded one.
 * Inputs: task id. Output: payout or null. Errors: throws on database failure.
 */
export async function getPayoutForTask(taskId: string): Promise<MockPayout | null> {
  const [row] = await db
    .select()
    .from(payouts)
    .where(eq(payouts.taskId, taskId))
    .limit(1);
  return row ? payoutRowToMock(row) : null;
}

/**
 * Lists payout requests, newest first.
 * Inputs: none. Output: payout rows. Errors: throws on database failure.
 */
export async function listPayouts(): Promise<MockPayout[]> {
  const rows = await db.select().from(payouts).orderBy(desc(payouts.createdAt));
  return rows.map(payoutRowToMock);
}

/**
 * Drops an unpaid payout row. A confirmed tx is left in place.
 * Inputs: task id. Output: none. Errors: throws on database failure.
 */
async function deleteUnpaidPayout(taskId: string): Promise<void> {
  const existing = await getPayoutForTask(taskId);
  if (!existing || existing.txHash || existing.badge === "allowed") return;
  await db.delete(payouts).where(eq(payouts.taskId, taskId));
}

/**
 * Aligns a GitHub task with the live pull request.
 * Closed, cancelled, deleted, or unmerged PRs become rejected: merge hash cleared, no payout.
 * Inputs: task id. Output: task plus pull life. Errors: throws when the task is missing.
 */
export async function syncTaskPullLife(taskId: string): Promise<{
  task: MockTask;
  pullLife: PullLife | null;
}> {
  const task = await getLiveTask(taskId);
  if (!task) throw new Error("Task not found");
  if (
    task.proofType !== "github_security_pr" ||
    !task.repo ||
    !task.agentPrNumber ||
    task.status === "paid"
  ) {
    return { task, pullLife: null };
  }

  const pullLife = await readPullLife(task.repo, task.agentPrNumber);
  if (pullLife === "rejected") {
    await deleteUnpaidPayout(taskId);
    const updated = await updateLiveTask(taskId, {
      status: "rejected",
      agentMergeSha: null,
    });
    return { task: updated ?? task, pullLife };
  }
  if (pullLife === "merged" && task.status === "rejected" && task.repo && task.agentPrNumber) {
    const snapshot = await getPullSnapshot(task.repo, task.agentPrNumber);
    const sha = snapshot?.mergeCommitSha?.toLowerCase();
    const updated = await updateLiveTask(taskId, {
      status: "reviewing",
      ...(sha && /^[0-9a-f]{40}$/.test(sha) ? { agentMergeSha: sha } : {}),
    });
    return { task: updated ?? task, pullLife };
  }
  return { task, pullLife };
}

/**
 * Asks the payout agent to request this task's bounty from the Bloxchain account.
 * Binds the request to the merge commit hash on the receipt or the recorded PR.
 * Inputs: task id. Output: payout row plus updated task. Errors: throws with a readable message on refusal or a missing task.
 */
export async function requestAgentPayout(taskId: string): Promise<{
  payout: MockPayout;
  task: MockTask;
  decision: AgentPayoutDecision;
}> {
  const synced = await syncTaskPullLife(taskId);
  const task = synced.task;
  if (task.proofType === "github_security_pr" && synced.pullLife !== "merged") {
    const life = synced.pullLife;
    const message =
      life === "rejected"
        ? "This pull request was cancelled, deleted, or closed without a merge. No merge commit and no payment."
        : life === "open"
          ? "No merge commit yet. The payout agent pays only after the pull request is merged."
          : "No confirmed merge commit. No payment.";
    throw new Error(message);
  }

  const existing = await getPayoutForTask(taskId);
  if (existing && (existing.badge === "waiting" || existing.badge === "blocked" || existing.badge === "allowed")) {
    if (existing.badge === "allowed" || existing.txHash) {
      throw new Error("This bounty is already paid");
    }
    return {
      payout: existing,
      task,
      decision: {
        outcome: existing.badge === "blocked" ? "block" : "queue",
        badge: existing.badge,
        taskStatus: task.status,
        mergeCommitSha: existing.mergeCommitSha ?? null,
        reason: existing.reason ?? "Payout request already recorded",
      },
    };
  }

  if (!task.workerEns?.trim()) {
    throw new Error("Task is not assigned — cannot request payout");
  }
  const workerEns = task.workerEns.trim();

  const proof = await getLiveProof(taskId);
  const hardFactsOk = proof ? proof.hardFacts.every((fact) => fact.ok) : false;
  const decision = decideAgentPayout({
    taskStatus: task.status,
    proofType: task.proofType,
    receiptMergeSha: proof?.receipt?.mergeCommitSha ?? null,
    recordedMergeSha: task.agentMergeSha ?? null,
    hardFactsOk: proof ? hardFactsOk : true,
    hasProof: Boolean(proof),
    aiVerdict: proof?.aiVerdict ?? null,
    payeeIsEns: !workerEns.toLowerCase().startsWith("0x"),
    chainReady: isBloxchainReady(),
    alreadySettled: false,
    amountUsd: task.bountyUsd,
    pullLife: synced.pullLife,
  });

  if (decision.outcome === "refuse") {
    throw new Error(decision.error);
  }

  const id = `pay_${taskId}`;
  const [row] = await db
    .insert(payouts)
    .values({
      id,
      taskId,
      workerEns,
      amountUsd: task.bountyUsd,
      mergeCommitSha: decision.mergeCommitSha,
      badge: decision.badge,
      reason: decision.reason,
      txHash: null,
      createdAt: new Date(),
    })
    .returning();
  if (!row) throw new Error("Failed to record payout request");

  const updated = await updateLiveTask(taskId, { status: decision.taskStatus });
  if (!updated) throw new Error("Failed to update task after payout request");

  /** Wake organiser CLI agent when a payout request is filed. */
  try {
    await setAgentModes({ payoutAgentOn: true, particleGuardOn: true });
  } catch {
    /* CLI wake is best-effort */
  }
  const bodyWithTx = notificationBodyWithTx(decision.reason, row.txHash);
  await createDeskNotification({
    audience: "organiser",
    kind: "agent",
    title:
      decision.outcome === "block"
        ? "Payout agent blocked request"
        : "Payout agent requested bounty",
    body: bodyWithTx,
    taskId,
  });
  await createDeskNotification({
    audience: "organiser",
    kind: "payout",
    title: decision.outcome === "block" ? "Payout blocked" : "Payout agent requested bounty",
    body: bodyWithTx,
    taskId,
  });
  await createDeskNotification({
    audience: "worker",
    kind: "payout",
    title: decision.outcome === "block" ? "Payout blocked" : "Bounty requested",
    body: bodyWithTx,
    taskId,
  });

  return { payout: payoutRowToMock(row), task: updated, decision };
}
