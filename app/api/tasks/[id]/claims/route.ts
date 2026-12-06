import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import {
  createTaskClaim,
  listClaimsForTask,
} from "@/lib/claims/claims";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * GET /api/tasks/[id]/claims — list claims for a market task.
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
    const claims = await listClaimsForTask(id);
    return NextResponse.json({ source: "live", claims });
  } catch (err) {
    console.error(
      "[api/tasks/id/claims] list failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to list claims" }, { status: 500 });
  }
}

/**
 * POST /api/tasks/[id]/claims — worker expresses interest (GitHub session required).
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
    const session = await getGithubConnectSession();
    if (!session || session.role !== "worker") {
      return NextResponse.json(
        { error: "Connect GitHub as a worker first" },
        { status: 401 },
      );
    }
    const body = (await request.json().catch(() => ({}))) as {
      skillsSnapshot?: string;
    };
    const claim = await createTaskClaim({
      taskId: id,
      githubLogin: session.login,
      skillsSnapshot: body.skillsSnapshot,
    });
    return NextResponse.json({ source: "live", claim }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to claim";
    const status =
      message.includes("already") ||
      message.includes("not open") ||
      message.includes("unresolved") ||
      message.includes("today") ||
      message.includes("max")
        ? 409
        : message.includes("not found")
          ? 404
          : 500;
    console.error("[api/tasks/id/claims] create failed", message);
    return NextResponse.json(
      {
        error: message,
        code: message.includes("unresolved")
          ? "AGENT_UNRESOLVED_FULL"
          : message.includes("today")
            ? "AGENT_DAILY_LIMIT"
            : undefined,
      },
      { status },
    );
  }
}
