import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getPayoutForTask, requestAgentPayout } from "@/lib/payouts/payouts";

/**
 * GET /api/tasks/[id]/payout — the agent request for this task, if any.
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
    const payout = await getPayoutForTask(id);
    return NextResponse.json({ source: "live", payout });
  } catch (err) {
    console.error(
      "[api/tasks/id/payout] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load payout" }, { status: 500 });
  }
}

/**
 * POST /api/tasks/[id]/payout — payout agent request.
 * Pays only when the pull request is merged. There is no organiser reject action.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const { id } = await context.params;
  try {
    const body = (await request.json().catch(() => ({}))) as { action?: string };
    if (body.action && body.action !== "pay") {
      return NextResponse.json(
        { error: "Rejection is not an organiser action. It follows the pull request." },
        { status: 400 },
      );
    }
    const result = await requestAgentPayout(id);
    return NextResponse.json({ source: "live", ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to request payout";
    const status = message === "Task not found" ? 404 : 400;
    console.error("[api/tasks/id/payout] post failed", message);
    return NextResponse.json({ error: message }, { status });
  }
}
