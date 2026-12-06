/**
 * Market claims: worker interest on listed tasks; organiser accepts → assign.
 */
import { and, desc, eq } from "drizzle-orm";
import { taskClaims, type TaskClaimRow } from "@/db/schema";
import { db } from "@/lib/db";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import type { ClaimStatus, MockTaskClaim } from "@/lib/mock/data";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { assignLiveTask, getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";
import {
  getWorkerByGithubLogin,
  upsertWorkerIdentity,
} from "@/lib/workers/workers";

/**
 * Maps a claim row to the UI shape.
 */
export function claimRowToMock(row: TaskClaimRow): MockTaskClaim {
  return {
    id: row.id,
    taskId: row.taskId,
    workerGithubLogin: row.workerGithubLogin,
    workerEns: row.workerEns,
    skillsSnapshot: row.skillsSnapshot ?? undefined,
    status: row.status as ClaimStatus,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Creates a pending claim for a listed market task.
 * Inputs: taskId + worker GitHub session fields. Outputs: MockTaskClaim.
 * Errors: throws if task missing, already assigned, or duplicate claim.
 */
export async function createTaskClaim(input: {
  taskId: string;
  githubLogin: string;
  skillsSnapshot?: string;
}): Promise<MockTaskClaim> {
  const login = input.githubLogin.trim().replace(/^@/, "");
  if (!login) throw new Error("Connect GitHub first");

  const task = await getLiveTask(input.taskId);
  if (!task) throw new Error("Task not found");
  if (task.workerEns && task.marketStatus === "assigned") {
    throw new Error("Task already assigned");
  }
  if (task.marketStatus !== "listed" && task.marketStatus !== "claimed") {
    throw new Error("Task is not open for claims");
  }

  const worker = await getWorkerByGithubLogin(login);
  const workerEns = (worker?.ensName || payeeEnsFromGithubLogin(login)).toLowerCase();
  const skills =
    input.skillsSnapshot?.trim() ||
    worker?.skills ||
    worker?.agentDescription ||
    null;

  await upsertWorkerIdentity({
    githubLogin: login,
    ensName: workerEns,
    displayName: worker?.displayName ?? login,
  });

  const id = `clm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date();
  try {
    const [row] = await db
      .insert(taskClaims)
      .values({
        id,
        taskId: input.taskId,
        workerGithubLogin: login,
        workerEns,
        skillsSnapshot: skills,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    if (!row) throw new Error("Failed to insert claim");

    await updateLiveTask(input.taskId, { marketStatus: "claimed" });
    await createDeskNotification({
      audience: "organiser",
      kind: "assignment",
      title: "New market claim",
      body: `@${login} claimed “${task.title}”`,
      taskId: input.taskId,
    });

    return claimRowToMock(row);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique") || msg.includes("task_claims_task_login")) {
      throw new Error("You already claimed this task");
    }
    throw err;
  }
}

/**
 * Lists claims for one task (newest first).
 */
export async function listClaimsForTask(taskId: string): Promise<MockTaskClaim[]> {
  const rows = await db
    .select()
    .from(taskClaims)
    .where(eq(taskClaims.taskId, taskId))
    .orderBy(desc(taskClaims.createdAt));
  return rows.map(claimRowToMock);
}

/**
 * Lists all pending claims (organiser inbox), newest first.
 */
export async function listPendingClaims(): Promise<MockTaskClaim[]> {
  const rows = await db
    .select()
    .from(taskClaims)
    .where(eq(taskClaims.status, "pending"))
    .orderBy(desc(taskClaims.createdAt));
  return rows.map(claimRowToMock);
}

/**
 * Lists claims for a worker GitHub login.
 */
export async function listClaimsForWorker(
  githubLogin: string,
): Promise<MockTaskClaim[]> {
  const login = githubLogin.trim().replace(/^@/, "");
  const rows = await db
    .select()
    .from(taskClaims)
    .where(eq(taskClaims.workerGithubLogin, login))
    .orderBy(desc(taskClaims.createdAt));
  return rows.map(claimRowToMock);
}

/**
 * Accepts a claim: assigns the task and rejects sibling pending claims.
 * Inputs: claim id. Outputs: { claim, task }. Errors: throws if not pending.
 */
export async function acceptClaim(claimId: string): Promise<{
  claim: MockTaskClaim;
  task: Awaited<ReturnType<typeof assignLiveTask>>;
}> {
  const [claim] = await db
    .select()
    .from(taskClaims)
    .where(eq(taskClaims.id, claimId))
    .limit(1);
  if (!claim) throw new Error("Claim not found");
  if (claim.status !== "pending") throw new Error("Claim is not pending");

  const task = await assignLiveTask(claim.taskId, {
    githubLogin: claim.workerGithubLogin,
    workerEns: claim.workerEns,
  });

  const now = new Date();
  const [accepted] = await db
    .update(taskClaims)
    .set({ status: "accepted", updatedAt: now })
    .where(eq(taskClaims.id, claimId))
    .returning();
  if (!accepted) throw new Error("Failed to accept claim");

  await db
    .update(taskClaims)
    .set({ status: "rejected", updatedAt: now })
    .where(
      and(
        eq(taskClaims.taskId, claim.taskId),
        eq(taskClaims.status, "pending"),
      ),
    );

  await createDeskNotification({
    audience: "worker",
    kind: "assignment",
    title: "Assigned on market",
    body: `You were assigned “${task.title}” → ${task.workerEns}`,
    taskId: task.id,
  });
  await createDeskNotification({
    audience: "organiser",
    kind: "assignment",
    title: "Claim accepted",
    body: `@${claim.workerGithubLogin} → ${task.workerEns} on “${task.title}”`,
    taskId: task.id,
  });

  return { claim: claimRowToMock(accepted), task };
}

/**
 * Rejects a single pending claim.
 */
export async function rejectClaim(claimId: string): Promise<MockTaskClaim> {
  const [claim] = await db
    .select()
    .from(taskClaims)
    .where(eq(taskClaims.id, claimId))
    .limit(1);
  if (!claim) throw new Error("Claim not found");
  if (claim.status !== "pending") throw new Error("Claim is not pending");

  const [row] = await db
    .update(taskClaims)
    .set({ status: "rejected", updatedAt: new Date() })
    .where(eq(taskClaims.id, claimId))
    .returning();
  if (!row) throw new Error("Failed to reject claim");

  await createDeskNotification({
    audience: "worker",
    kind: "assignment",
    title: "Claim declined",
    body: `Your claim on task ${claim.taskId} was declined`,
    taskId: claim.taskId,
  });

  return claimRowToMock(row);
}
