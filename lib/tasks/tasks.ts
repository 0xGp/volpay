/**
 * Live task domain: market list + assigned bounties from Postgres.
 */
import { and, desc, eq, isNull, or } from "drizzle-orm";
import { tasks, type TaskRow } from "@/db/schema";
import { db } from "@/lib/db";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import type {
  AgentWorkPhase,
  MarketStatus,
  MockTask,
  ProofType,
  TaskStatus,
} from "@/lib/mock/data";
import { normalizeMarketTags } from "@/lib/market/tags";
import { upsertWorkerIdentity } from "@/lib/workers/workers";

export interface CreateLiveTaskInput {
  title: string;
  checklist: string[];
  bountyUsd: number;
  proofType: ProofType;
  /** Optional at create — omit to list on the market. */
  workerEns?: string;
  githubLogin?: string;
  repo?: string;
  issue?: string;
  organiserEns?: string;
  /** Up to 3 catalog tag ids for rules match. */
  tags?: string[];
}

/**
 * Maps a DB task row into the UI MockTask shape used by boards.
 */
export function taskRowToMock(row: TaskRow): MockTask {
  return {
    id: row.id,
    title: row.title,
    checklist: row.checklist ?? [],
    bountyUsd: row.bountyUsd,
    proofType: row.proofType as ProofType,
    workerEns: row.workerEns ?? undefined,
    githubLogin: row.githubLogin ?? undefined,
    status: row.status as TaskStatus,
    marketStatus: (row.marketStatus as MarketStatus | null) ?? "listed",
    tags: normalizeMarketTags(row.tags ?? []),
    createdAt: row.createdAt.toISOString(),
    repo: row.repo ?? undefined,
    issue: row.issue ?? undefined,
    agentPhase: (row.agentPhase as AgentWorkPhase | null) ?? undefined,
    agentPrNumber: row.agentPrNumber ?? undefined,
    agentMergeSha: row.agentMergeSha ?? undefined,
    organiserEns: row.organiserEns ?? undefined,
  };
}

/**
 * Creates a market listing (no assignee) or a directly assigned task.
 * Inputs: create form fields. Outputs: MockTask. Errors: throws on DB failure.
 */
export async function createLiveTask(input: CreateLiveTaskInput): Promise<MockTask> {
  const githubLogin = input.githubLogin?.trim().replace(/^@/, "") || undefined;
  const workerEns =
    input.workerEns?.trim() ||
    (githubLogin ? payeeEnsFromGithubLogin(githubLogin) : undefined);

  if (githubLogin && workerEns) {
    await upsertWorkerIdentity({
      githubLogin,
      ensName: workerEns,
      displayName: githubLogin,
    });
  }

  const assigned = Boolean(workerEns);
  const tags = normalizeMarketTags(input.tags ?? []);
  const id = `tsk_live_${Date.now().toString(36)}`;
  const now = new Date();
  const [row] = await db
    .insert(tasks)
    .values({
      id,
      title: input.title.trim(),
      checklist: input.checklist,
      bountyUsd: input.bountyUsd,
      proofType: input.proofType,
      workerEns: workerEns ?? null,
      githubLogin: githubLogin ?? null,
      repo: input.repo?.trim() || null,
      issue: input.issue?.trim() || null,
      tags,
      status: "open",
      marketStatus: assigned ? "assigned" : "listed",
      agentPhase:
        input.proofType === "github_security_pr"
          ? assigned
            ? "awaiting_start"
            : null
          : null,
      organiserEns: input.organiserEns ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!row) throw new Error("Failed to insert task");
  return taskRowToMock(row);
}

/**
 * Lists all tasks newest-first (organiser + public board).
 */
export async function listLiveTasks(): Promise<MockTask[]> {
  const rows = await db.select().from(tasks).orderBy(desc(tasks.createdAt));
  return rows.map(taskRowToMock);
}

/**
 * Lists open market listings (no assignee yet).
 */
export async function listLiveMarketListings(): Promise<MockTask[]> {
  const rows = await db
    .select()
    .from(tasks)
    .where(
      or(
        eq(tasks.marketStatus, "listed"),
        and(eq(tasks.marketStatus, "claimed"), isNull(tasks.workerEns)),
      ),
    )
    .orderBy(desc(tasks.createdAt));
  return rows.map(taskRowToMock);
}

/**
 * Lists tasks assigned to a worker ENS (exact match).
 */
export async function listLiveTasksForWorker(workerEns: string): Promise<MockTask[]> {
  const rows = await db
    .select()
    .from(tasks)
    .where(eq(tasks.workerEns, workerEns.trim()))
    .orderBy(desc(tasks.createdAt));
  return rows.map(taskRowToMock);
}

/**
 * Lists GitHub-security tasks for a worker ENS and/or GitHub login.
 */
export async function listLiveGithubTasksForWorker(opts: {
  workerEns?: string;
  githubLogin?: string;
}): Promise<MockTask[]> {
  const ens = opts.workerEns?.trim().toLowerCase();
  const login = opts.githubLogin?.trim().toLowerCase();
  const rows = await db.select().from(tasks).orderBy(desc(tasks.createdAt));
  return rows
    .filter((row) => {
      if (row.proofType !== "github_security_pr") return false;
      if (!row.workerEns) return false;
      if (ens && row.workerEns.toLowerCase() === ens) return true;
      if (login && row.githubLogin?.toLowerCase() === login) return true;
      return false;
    })
    .map(taskRowToMock);
}

/**
 * Fetches one task by id.
 */
export async function getLiveTask(id: string): Promise<MockTask | null> {
  const [row] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  return row ? taskRowToMock(row) : null;
}

/**
 * Assigns a payee to a listed/claimed task (exclusive GitHub↔ENS).
 * Inputs: task id + login (+ optional ens). Outputs: updated MockTask.
 * Errors: throws if task missing or already assigned to someone else.
 */
export async function assignLiveTask(
  taskId: string,
  input: { githubLogin: string; workerEns?: string },
): Promise<MockTask> {
  const githubLogin = input.githubLogin.trim().replace(/^@/, "");
  if (!githubLogin) throw new Error("githubLogin is required");
  const workerEns = (
    input.workerEns?.trim() || payeeEnsFromGithubLogin(githubLogin)
  ).toLowerCase();

  const existing = await getLiveTask(taskId);
  if (!existing) throw new Error("Task not found");
  if (
    existing.workerEns &&
    existing.workerEns.toLowerCase() !== workerEns &&
    existing.marketStatus === "assigned"
  ) {
    throw new Error(`Task already assigned to ${existing.workerEns}`);
  }

  await upsertWorkerIdentity({
    githubLogin,
    ensName: workerEns,
    displayName: githubLogin,
  });

  const [row] = await db
    .update(tasks)
    .set({
      workerEns,
      githubLogin,
      marketStatus: "assigned",
      agentPhase:
        existing.proofType === "github_security_pr" ? "awaiting_start" : null,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, taskId))
    .returning();
  if (!row) throw new Error("Failed to assign task");
  return taskRowToMock(row);
}

/**
 * Updates task status / agent phase / PR / market fields after proof or agent steps.
 */
export async function updateLiveTask(
  id: string,
  patch: Partial<{
    status: TaskStatus;
    marketStatus: MarketStatus;
    agentPhase: AgentWorkPhase | null;
    agentPrNumber: number | null;
    agentMergeSha: string | null;
  }>,
): Promise<MockTask | null> {
  const [row] = await db
    .update(tasks)
    .set({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.marketStatus ? { marketStatus: patch.marketStatus } : {}),
      ...(patch.agentPhase !== undefined
        ? { agentPhase: patch.agentPhase }
        : {}),
      ...(patch.agentPrNumber !== undefined
        ? { agentPrNumber: patch.agentPrNumber }
        : {}),
      ...(patch.agentMergeSha !== undefined
        ? { agentMergeSha: patch.agentMergeSha }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, id))
    .returning();
  return row ? taskRowToMock(row) : null;
}
