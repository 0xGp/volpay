import { NextResponse } from "next/server";
import { getAgentCapacity } from "@/lib/claims/capacity";
import { agentTakeOverClaims } from "@/lib/claims/claims";
import { isDatabaseConfigured } from "@/lib/db";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * POST /api/workers/me/takeover — agent claims open listings that match skill tags.
 * Human must turn the dev agent on and set profile tags first. Rules-based (no LLM).
 * Errors: 409 when the agent is off, tags are missing, or capacity is full (2/day or 2 unresolved).
 */
export async function POST() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const session = await getGithubConnectSession();
  if (!session || session.role !== "worker") {
    return NextResponse.json(
      { error: "Connect GitHub as a worker first" },
      { status: 401 },
    );
  }
  try {
    const result = await agentTakeOverClaims(session.login);
    return NextResponse.json({ source: "live", ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Take over failed";
    const capacityBlocked =
      message.includes("unresolved") ||
      message.includes("today") ||
      message.includes("max");
    const agentOff = message.includes("Turn the dev agent");
    const status =
      message.includes("skill tags") || capacityBlocked || agentOff ? 409 : 500;
    console.error("[api/workers/me/takeover]", message);
    let capacity = undefined;
    if (capacityBlocked) {
      try {
        capacity = await getAgentCapacity(session.login);
      } catch {
        /* omit capacity on secondary failure */
      }
    }
    return NextResponse.json(
      {
        error: message,
        code: message.includes("unresolved")
          ? "AGENT_UNRESOLVED_FULL"
          : message.includes("today")
            ? "AGENT_DAILY_LIMIT"
            : undefined,
        capacity,
      },
      { status },
    );
  }
}
