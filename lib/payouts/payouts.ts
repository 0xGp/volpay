/**
 * Payout agent requests stored in Postgres.
 * A request stays waiting until a Bloxchain tx is confirmed. This module never invents a tx hash.
 */
import { desc, eq } from "drizzle-orm";
import { payouts, tasks, type PayoutRow } from "@/db/schema";
import { db } from "@/lib/db";
import { getPullSnapshot, readPullLife, type PullLife } from "@/lib/github";
import type { MockPayout, MockTask } from "@/lib/mock/data";
import {
  isLivePayoutSubmitEnabled,
  setAgentModes,
} from "@/lib/agents/modes";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { getLiveProof } from "@/lib/proofs/proofs";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";
import {
  isRelaySubmitReady,
  submitErc20Payout,
  submitPayoutInputFromEnv,
} from "@/lib/bloxchain/submit-payout";
import { resolveEnsName } from "@/lib/ens";
import { decideAgentPayout, type AgentPayoutDecision } from "@/lib/payouts/decide";
import { readOrganiserFund } from "@/lib/payouts/funds";
import { notificationBodyWithTx } from "@/lib/wallet/tx-link";
import type { Address } from "viem";

/**
 * True when relay keys are present (Settings toggles checked separately).
 * Inputs: process env. Output: boolean. Errors: none. Never logs secret values.
 */
export function isBloxchainReady(): boolean {
  return isRelaySubmitReady();
}

/**
 * Maps a payout row into the UI payout shape.
 * Inputs: database row + optional listing organiser. Output: MockPayout. Errors: none.
 */
export function payoutRowToMock(
  row: PayoutRow,
  organiserEns?: string | null,
): MockPayout {
  const badge = row.badge === "allowed" || row.badge === "blocked" || row.badge === "waiting"
    ? row.badge
    : "waiting";
  const from = organiserEns?.trim().toLowerCase() || undefined;
  return {
    id: row.id,
    taskId: row.taskId,
    workerEns: row.workerEns,
    amountUsd: row.amountUsd,
    badge,
    txHash: row.txHash ?? undefined,
    reason: row.reason ?? undefined,
    mergeCommitSha: row.mergeCommitSha ?? undefined,
    organiserEns: from,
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
 * Lists payout requests, newest first, with listing organiser ENS when known.
 * Inputs: none. Output: payout rows. Errors: throws on database failure.
 */
export async function listPayouts(): Promise<MockPayout[]> {
  const rows = await db
    .select({
      payout: payouts,
      organiserEns: tasks.organiserEns,
    })
    .from(payouts)
    .leftJoin(tasks, eq(tasks.id, payouts.taskId))
    .orderBy(desc(payouts.createdAt));
  return rows.map((row) => payoutRowToMock(row.payout, row.organiserEns));
}

/**
 * Lists payouts funded by one organiser ENS only.
 * Inputs: organiser ENS. Output: that organiser's payout rows. Errors: throws on DB failure.
 */
export async function listPayoutsForOrganiser(
  organiserEns: string,
): Promise<MockPayout[]> {
  const key = organiserEns.trim().toLowerCase();
  if (!key) return [];
  const all = await listPayouts();
  return all.filter((p) => (p.organiserEns ?? "").toLowerCase() === key);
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
  if (existing && (existing.badge === "allowed" || existing.txHash)) {
    throw new Error("This bounty is already paid");
  }
  if (existing?.badge === "blocked") {
    return {
      payout: existing,
      task,
      decision: {
        outcome: "block",
        badge: "blocked",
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
  const organiserEns = task.organiserEns?.trim().toLowerCase() ?? "";
  const fund = organiserEns
    ? await readOrganiserFund(organiserEns)
    : { availableUsd: 0 };
  const liveSubmit = await isLivePayoutSubmitEnabled();
  const decision = decideAgentPayout({
    taskStatus: task.status,
    proofType: task.proofType,
    receiptMergeSha: proof?.receipt?.mergeCommitSha ?? null,
    recordedMergeSha: task.agentMergeSha ?? null,
    hardFactsOk: proof ? hardFactsOk : true,
    hasProof: Boolean(proof),
    aiVerdict: proof?.aiVerdict ?? null,
    payeeIsEns: !workerEns.toLowerCase().startsWith("0x"),
    chainReady: liveSubmit,
    alreadySettled: false,
    amountUsd: task.bountyUsd,
    pullLife: synced.pullLife,
    organiserEns: organiserEns || null,
    organiserAvailableUsd: fund.availableUsd,
  });

  if (decision.outcome === "refuse") {
    throw new Error(decision.error);
  }

  let badge = decision.badge;
  let reason = decision.reason;
  let taskStatus = decision.taskStatus;
  let txHash: string | null = null;
  let outcome = decision.outcome;

  if (decision.outcome === "queue" && liveSubmit) {
    const settled = await settleQueuedPayout({
      workerEns,
      amountUsd: task.bountyUsd,
      mergeCommitSha: decision.mergeCommitSha,
    });
    badge = settled.badge;
    reason = settled.reason;
    taskStatus = settled.taskStatus;
    txHash = settled.txHash;
    outcome = settled.outcome;
  }

  /** Persist the hash in reason so every UI surface can linkify it. */
  reason = notificationBodyWithTx(reason, txHash);

  const id = `pay_${taskId}`;
  let row: PayoutRow | undefined;
  if (existing) {
    const [updatedRow] = await db
      .update(payouts)
      .set({
        workerEns,
        amountUsd: task.bountyUsd,
        mergeCommitSha: decision.mergeCommitSha,
        badge,
        reason,
        txHash,
      })
      .where(eq(payouts.taskId, taskId))
      .returning();
    row = updatedRow;
  } else {
    const [inserted] = await db
      .insert(payouts)
      .values({
        id,
        taskId,
        workerEns,
        amountUsd: task.bountyUsd,
        mergeCommitSha: decision.mergeCommitSha,
        badge,
        reason,
        txHash,
        createdAt: new Date(),
      })
      .returning();
    row = inserted;
  }
  if (!row) throw new Error("Failed to record payout request");

  const updated = await updateLiveTask(taskId, { status: taskStatus });
  if (!updated) throw new Error("Failed to update task after payout request");

  /** Wake organiser CLI agent when a payout request is filed. */
  try {
    await setAgentModes({ payoutAgentOn: true, particleGuardOn: true });
  } catch {
    /* CLI wake is best-effort */
  }
  const bodyWithTx = notificationBodyWithTx(reason, txHash);
  await createDeskNotification({
    audience: "organiser",
    kind: "agent",
    title:
      outcome === "block"
        ? "Payout agent blocked request"
        : badge === "allowed"
          ? "Payout agent settled on-chain"
          : "Payout agent requested bounty",
    body: bodyWithTx,
    taskId,
  });
  await createDeskNotification({
    audience: "organiser",
    kind: "payout",
    title:
      outcome === "block"
        ? "Payout blocked"
        : badge === "allowed"
          ? "Payout confirmed on Sepolia"
          : "Payout agent requested bounty",
    body: bodyWithTx,
    taskId,
  });
  await createDeskNotification({
    audience: "worker",
    kind: "payout",
    title:
      outcome === "block"
        ? "Payout blocked"
        : badge === "allowed"
          ? "Payment confirmed"
          : "Bounty requested",
    body: bodyWithTx,
    taskId,
  });

  return {
    payout: payoutRowToMock(row),
    task: updated,
    decision: {
      outcome,
      badge,
      taskStatus,
      mergeCommitSha: decision.mergeCommitSha,
      reason,
    },
  };
}

/**
 * Resolves the worker ENS and asks the relay to submit the transfer.
 * Inputs: ENS payee, amount, optional merge SHA. Output: badge, reason, status, hash.
 * Errors: none — failures become blocked or waiting results.
 */
async function settleQueuedPayout(input: {
  workerEns: string;
  amountUsd: number;
  mergeCommitSha: string | null;
}): Promise<{
  outcome: "queue" | "block";
  badge: "waiting" | "allowed" | "blocked";
  taskStatus: MockTask["status"];
  reason: string;
  txHash: string | null;
}> {
  const resolved = await resolveEnsName(input.workerEns);
  if (!resolved.address) {
    return {
      outcome: "block",
      badge: "blocked",
      taskStatus: "blocked",
      reason: `Worker ENS ${input.workerEns} did not resolve on Sepolia. ${resolved.error ?? ""}`.trim(),
      txHash: null,
    };
  }

  const submitted = await submitErc20Payout(
    submitPayoutInputFromEnv({
      payee: resolved.address as Address,
      amountUsd: input.amountUsd,
    }),
  );

  if (submitted.ok) {
    const mergeNote = input.mergeCommitSha
      ? ` for merge ${input.mergeCommitSha}`
      : "";
    return {
      outcome: "queue",
      badge: "allowed",
      taskStatus: "paid",
      reason: `Payout agent requested $${input.amountUsd}${mergeNote}. Relay submitted. Paid to ${input.workerEns} → ${resolved.address}.`,
      txHash: submitted.txHash,
    };
  }

  return {
    outcome: "block",
    badge: "blocked",
    taskStatus: "blocked",
    reason: `Relay submit failed on Sepolia: ${submitted.error}`,
    txHash: submitted.txHash ?? null,
  };
}
