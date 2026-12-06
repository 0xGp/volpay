/**
 * Market claims: worker interest on listed tasks; organiser accepts → assign.
 */
import { and, desc, eq } from "drizzle-orm";
import { taskClaims, tasks, type TaskClaimRow } from "@/db/schema";
import { db } from "@/lib/db";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import type { ClaimStatus, MockTask, MockTaskClaim } from "@/lib/mock/data";
import {
  marketTagLabel,
  overlappingTags,
  tagsMatch,
} from "@/lib/market/tags";
import { createDeskNotification } from "@/lib/notifications/notifications";
import {
  assignLiveTask,
  getLiveTask,
  listLiveMarketListings,
  updateLiveTask,
} from "@/lib/tasks/tasks";
import {
  getWorkerByGithubLogin,
  upsertWorkerIdentity,
  workerAgentOffReason,
} from "@/lib/workers/workers";
import {
  assertAgentCanPickup,
  getAgentCapacity,
  type AgentCapacityState,
} from "@/lib/claims/capacity";

/** Claim row with listing title/bounty for the worker claims table. */
export type WorkerClaimRow = MockTaskClaim & {
  title: string;
  bountyUsd: number | null;
  repo: string | null;
};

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
  /** When true, refuse if worker skill tags do not overlap task tags. */
  requireTagMatch?: boolean;
}): Promise<MockTaskClaim> {
  const login = input.githubLogin.trim().replace(/^@/, "");
  if (!login) throw new Error("Connect GitHub first");

  await assertAgentCanPickup(login);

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
  const workerTags = worker?.skillTags ?? [];
  if (input.requireTagMatch && !tagsMatch(task.tags, workerTags)) {
    throw new Error("No tag overlap — set matching skill tags or pick another listing");
  }

  const overlap = overlappingTags(task.tags, workerTags);
  const skills =
    input.skillsSnapshot?.trim() ||
    (overlap.length
      ? overlap.map(marketTagLabel).join(", ")
      : null) ||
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
      body: `@${login} claimed “${task.title}”${
        overlap.length ? ` · tags ${overlap.join(", ")}` : ""
      }`,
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
 * Agent takeover: claim every open listing that overlaps the worker's skill tags.
 * Inputs: GitHub login. Outputs: claimed tasks + skip reasons.
 * Errors: throws when the profile toggle is off, or when the worker has no tags.
 */
export async function agentTakeOverClaims(githubLogin: string): Promise<{
  claimed: MockTaskClaim[];
  matched: MockTask[];
  skipped: { taskId: string; reason: string }[];
  capacity: AgentCapacityState;
}> {
  const login = githubLogin.trim().replace(/^@/, "");
  const worker = await getWorkerByGithubLogin(login);
  const workerTags = worker?.skillTags ?? [];
  const agentOff = workerAgentOffReason(worker?.agentOn);
  if (agentOff) {
    throw new Error(agentOff);
  }
  if (workerTags.length === 0) {
    throw new Error("Set skill tags on Profile before Take over");
  }

  let capacity = await assertAgentCanPickup(login);

  const listings = await listLiveMarketListings();
  const claimed: MockTaskClaim[] = [];
  const matched: MockTask[] = [];
  const skipped: { taskId: string; reason: string }[] = [];

  for (const task of listings) {
    if (capacity.remaining <= 0) {
      skipped.push({
        taskId: task.id,
        reason: capacity.error ?? "Agent capacity full",
      });
      continue;
    }
    if (!tagsMatch(task.tags, workerTags)) {
      skipped.push({ taskId: task.id, reason: "no tag overlap" });
      continue;
    }
    matched.push(task);
    try {
      const claim = await createTaskClaim({
        taskId: task.id,
        githubLogin: login,
        requireTagMatch: true,
      });
      claimed.push(claim);
      capacity = await getAgentCapacity(login);
    } catch (err) {
      skipped.push({
        taskId: task.id,
        reason: err instanceof Error ? err.message : "claim failed",
      });
      capacity = await getAgentCapacity(login);
      if (capacity.remaining <= 0) break;
    }
  }

  if (claimed.length > 0) {
    await createDeskNotification({
      audience: "worker",
      kind: "agent",
      title: "Agent claimed listings",
      body: `Take over claimed ${claimed.length} matching bount${claimed.length === 1 ? "y" : "ies"} (${capacity.unresolved}/${capacity.maxUnresolved} open)`,
    });
  }

  return { claimed, matched, skipped, capacity };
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
  const detailed = await listClaimsForWorkerDetailed(githubLogin);
  return detailed.map(
    ({ title: _title, bountyUsd: _bounty, repo: _repo, ...claim }) => claim,
  );
}

/**
 * Lists worker claims joined with listing title/bounty for the claims table.
 * Inputs: GitHub login. Output: WorkerClaimRow[] newest first. Errors: DB throws.
 */
export async function listClaimsForWorkerDetailed(
  githubLogin: string,
): Promise<WorkerClaimRow[]> {
  const login = githubLogin.trim().replace(/^@/, "");
  const rows = await db
    .select({
      claim: taskClaims,
      title: tasks.title,
      bountyUsd: tasks.bountyUsd,
      repo: tasks.repo,
    })
    .from(taskClaims)
    .leftJoin(tasks, eq(taskClaims.taskId, tasks.id))
    .where(eq(taskClaims.workerGithubLogin, login))
    .orderBy(desc(taskClaims.createdAt));
  return rows.map((row) => ({
    ...claimRowToMock(row.claim),
    title: row.title ?? row.claim.taskId,
    bountyUsd: row.bountyUsd ?? null,
    repo: row.repo ?? null,
  }));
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
