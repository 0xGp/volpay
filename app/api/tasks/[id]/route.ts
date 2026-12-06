import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { syncTaskPullLife } from "@/lib/payouts/payouts";
import { getLiveProof } from "@/lib/proofs/proofs";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";
import type { AgentWorkPhase, TaskStatus } from "@/lib/mock/data";

/**
 * GET /api/tasks/[id] — one live task + optional proof.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const { id } = await context.params;
  try {
    const loaded = await getLiveTask(id);
    if (!loaded) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    const synced = await syncTaskPullLife(id);
    const proof = await getLiveProof(id);
    return NextResponse.json({
      source: "live",
      task: synced.task,
      proof,
      pullLife: synced.pullLife,
    });
  } catch (err) {
    console.error(
      "[api/tasks/id] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load task" }, { status: 500 });
  }
}

/**
 * PATCH /api/tasks/[id] — update status / agent phase (worker desk).
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const { id } = await context.params;
  try {
    const body = (await request.json()) as {
      status?: TaskStatus;
      agentPhase?: AgentWorkPhase | null;
      agentPrNumber?: number | null;
      agentMergeSha?: string | null;
    };

    if (body.agentPrNumber !== undefined && body.agentPrNumber !== null) {
      if (!Number.isInteger(body.agentPrNumber) || body.agentPrNumber < 1) {
        return NextResponse.json(
          { error: "agentPrNumber must be a positive integer" },
          { status: 400 },
        );
      }
    }
    if (body.agentMergeSha !== undefined && body.agentMergeSha !== null) {
      if (!/^[0-9a-f]{40}$/i.test(body.agentMergeSha.trim())) {
        return NextResponse.json(
          { error: "agentMergeSha must be 40 hex characters" },
          { status: 400 },
        );
      }
      body.agentMergeSha = body.agentMergeSha.trim().toLowerCase();
    }

    const task = await updateLiveTask(id, body);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ source: "live", task });
  } catch (err) {
    console.error(
      "[api/tasks/id] patch failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}
