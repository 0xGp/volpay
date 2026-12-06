/**
 * Live proof submissions stored in Postgres.
 */
import { eq } from "drizzle-orm";
import { proofs, type ProofRow } from "@/db/schema";
import { db } from "@/lib/db";
import type { AiVerdict, MockGithubProofReceipt, MockProof } from "@/lib/mock/data";
import { updateLiveTask } from "@/lib/tasks/tasks";

export interface SubmitLiveProofInput {
  taskId: string;
  proofType: "github_security_pr" | "signed_check_in";
  receipt?: MockGithubProofReceipt;
  payload?: string;
  hardFacts: { label: string; ok: boolean }[];
  aiVerdict: AiVerdict;
  aiReasons: string[];
  submittedAt?: string;
}

/**
 * Maps a proof row into the UI MockProof shape.
 */
export function proofRowToMock(row: ProofRow): MockProof {
  return {
    taskId: row.taskId,
    submittedAt: row.submittedAt.toISOString(),
    receipt: row.receipt
      ? (row.receipt as unknown as MockGithubProofReceipt)
      : undefined,
    payload: row.payload ?? undefined,
    hardFacts: row.hardFacts ?? [],
    aiVerdict: row.aiVerdict as AiVerdict,
    aiReasons: row.aiReasons ?? [],
  };
}

/**
 * Upserts a proof for a task and marks the task reviewing / proof_submitted.
 */
export async function submitLiveProof(
  input: SubmitLiveProofInput,
): Promise<MockProof> {
  const submittedAt = input.submittedAt
    ? new Date(input.submittedAt)
    : new Date();
  const id = `prf_${input.taskId}`;
  const existing = await getLiveProof(input.taskId);

  let row: ProofRow | undefined;
  if (existing) {
    const [updated] = await db
      .update(proofs)
      .set({
        proofType: input.proofType,
        receipt: input.receipt
          ? (input.receipt as unknown as Record<string, unknown>)
          : null,
        payload: input.payload ?? null,
        hardFacts: input.hardFacts,
        aiVerdict: input.aiVerdict,
        aiReasons: input.aiReasons,
        submittedAt,
      })
      .where(eq(proofs.taskId, input.taskId))
      .returning();
    row = updated;
  } else {
    const [inserted] = await db
      .insert(proofs)
      .values({
        id,
        taskId: input.taskId,
        proofType: input.proofType,
        receipt: input.receipt
          ? (input.receipt as unknown as Record<string, unknown>)
          : null,
        payload: input.payload ?? null,
        hardFacts: input.hardFacts,
        aiVerdict: input.aiVerdict,
        aiReasons: input.aiReasons,
        submittedAt,
      })
      .returning();
    row = inserted;
  }

  if (!row) throw new Error("Failed to store proof");

  await updateLiveTask(input.taskId, {
    status: "reviewing",
    agentPhase:
      input.proofType === "github_security_pr" ? "proof_submitted" : null,
  });

  return proofRowToMock(row);
}

/**
 * Fetches the proof for a task id, if any.
 */
export async function getLiveProof(taskId: string): Promise<MockProof | null> {
  const [row] = await db
    .select()
    .from(proofs)
    .where(eq(proofs.taskId, taskId))
    .limit(1);
  return row ? proofRowToMock(row) : null;
}

/**
 * Lists all proofs keyed by task id (for batch board hydration).
 */
export async function listLiveProofsByTask(): Promise<Record<string, MockProof>> {
  const rows = await db.select().from(proofs);
  const out: Record<string, MockProof> = {};
  for (const row of rows) {
    out[row.taskId] = proofRowToMock(row);
  }
  return out;
}
