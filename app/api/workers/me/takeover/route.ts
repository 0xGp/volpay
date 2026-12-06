import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { agentTakeOverClaims } from "@/lib/claims/claims";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * POST /api/workers/me/takeover — agent claims open listings that match skill tags.
 * Human must have set profile tags first. Rules-based (no LLM).
 */
export async function POST() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    if (!session || session.role !== "worker") {
      return NextResponse.json(
        { error: "Connect GitHub as a worker first" },
        { status: 401 },
      );
    }
    const result = await agentTakeOverClaims(session.login);
    return NextResponse.json({ source: "live", ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Take over failed";
    const status = message.includes("skill tags") ? 400 : 500;
    console.error("[api/workers/me/takeover]", message);
    return NextResponse.json({ error: message }, { status });
  }
}
