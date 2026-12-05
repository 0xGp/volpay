/**
 * Payout agent requests stored in Postgres.
 * A request stays waiting until a Bloxchain tx is confirmed. This module never invents a tx hash.
 */
import { desc, eq } from "drizzle-orm";
import { payouts, type PayoutRow } from "@/db/schema";
import { db } from "@/lib/db";
import type { MockPayout, MockTask } from "@/lib/mock/data";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { getLiveProof } from "@/lib/proofs/proofs";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";
import { decideAgentPayout, type AgentPayoutDecision } from "@/lib/payouts/decide";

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
 * Asks the payout agent to request this task's bounty from the Bloxchain account.
 * Binds the request to the merge commit hash on the receipt or the recorded PR.
 * Inputs: task id. Output: payout row plus updated task. Errors: throws with a readable message on refusal or a missing task.
 */
export async function requestAgentPayout(taskId: string): Promise<{
  payout: MockPayout;
  task: MockTask;
  decision: AgentPayoutDecision;
}> {
  const task = await getLiveTask(taskId);
  if (!task) throw new Error("Task not found");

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
    payeeIsEns: !task.workerEns.trim().toLowerCase().startsWith("0x"),
    chainReady: isBloxchainReady(),
    alreadySettled: false,
    amountUsd: task.bountyUsd,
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
      workerEns: task.workerEns,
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

  await createDeskNotification({
    audience: "organiser",
    kind: "payout",
    title: decision.outcome === "block" ? "Payout blocked" : "Payout agent requested bounty",
    body: decision.reason,
    taskId,
  });
  await createDeskNotification({
    audience: "worker",
    kind: "payout",
    title: decision.outcome === "block" ? "Payout blocked" : "Bounty requested",
    body: decision.reason,
    taskId,
  });

  return { payout: payoutRowToMock(row), task: updated, decision };
}

/**
 * Organiser rejects a proof. Does not pay. Marks any open request blocked.
 * Inputs: task id. Output: updated task and payout if one existed.
 * Errors: throws when the task is missing or already paid.
 */
export async function rejectTaskProof(taskId: string): Promise<{
  task: MockTask;
  payout: MockPayout | null;
}> {
  const task = await getLiveTask(taskId);
  if (!task) throw new Error("Task not found");
  if (task.status === "paid") throw new Error("This bounty is already paid");

  const existing = await getPayoutForTask(taskId);
  if (existing?.badge === "allowed" || existing?.txHash) {
    throw new Error("This bounty is already paid");
  }

  let payout: MockPayout | null = existing;
  if (existing && existing.badge !== "blocked") {
    const [row] = await db
      .update(payouts)
      .set({
        badge: "blocked",
        reason: "Organiser rejected the proof. The payout agent did not submit it.",
      })
      .where(eq(payouts.taskId, taskId))
      .returning();
    payout = row ? payoutRowToMock(row) : existing;
  }

  const updated = await updateLiveTask(taskId, { status: "rejected" });
  if (!updated) throw new Error("Failed to reject task");

  await createDeskNotification({
    audience: "worker",
    kind: "proof",
    title: "Proof rejected",
    body: `The organiser rejected the proof for ${task.title}. No bounty was requested.`,
    taskId,
  });

  return { task: updated, payout };
}
