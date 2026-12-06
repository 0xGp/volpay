import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { readOrganiserFund } from "@/lib/payouts/funds";
import { getLiveTask } from "@/lib/tasks/tasks";

/**
 * GET /api/tasks/[id]/fund — whether this bounty's organiser can cover it.
 * Does not return another organiser's balance.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const { id } = await context.params;
    const task = await getLiveTask(id);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    const organiserEns = task.organiserEns?.trim().toLowerCase() ?? "";
    if (!organiserEns) {
      return NextResponse.json({
        source: "live",
        organiserEns: null,
        covers: false,
      });
    }
    const fund = await readOrganiserFund(organiserEns);
    return NextResponse.json({
      source: "live",
      organiserEns,
      covers: fund.availableUsd >= task.bountyUsd,
    });
  } catch (err) {
    console.error(
      "[api/tasks/id/fund] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to read bounty fund" }, { status: 500 });
  }
}
