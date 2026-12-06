import { NextResponse } from "next/server";
import { getAgentModes, setAgentModes } from "@/lib/agents/modes";
import { isDatabaseConfigured } from "@/lib/db";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * Requires an organiser GitHub session.
 */
async function requireOrganiser(): Promise<NextResponse | null> {
  const session = await getGithubConnectSession();
  if (!session || session.role !== "organiser") {
    return NextResponse.json(
      { error: "Connect as an organiser first" },
      { status: 401 },
    );
  }
  return null;
}

/**
 * GET /api/organiser/agent-modes — payout + Particle Guard toggles + relay readiness.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const denied = await requireOrganiser();
  if (denied) return denied;
  try {
    const modes = await getAgentModes();
    return NextResponse.json({ source: "live", ...modes });
  } catch (err) {
    console.error(
      "[api/organiser/agent-modes] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load agent modes" }, { status: 500 });
  }
}

/**
 * PATCH /api/organiser/agent-modes — turn payout agent and/or Particle Guard on or off.
 */
export async function PATCH(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const denied = await requireOrganiser();
  if (denied) return denied;
  try {
    const body = (await request.json()) as {
      payoutAgentOn?: boolean;
      particleGuardOn?: boolean;
    };
    if (
      typeof body.payoutAgentOn !== "boolean" &&
      typeof body.particleGuardOn !== "boolean"
    ) {
      return NextResponse.json(
        { error: "Set payoutAgentOn and/or particleGuardOn" },
        { status: 400 },
      );
    }
    const modes = await setAgentModes({
      payoutAgentOn: body.payoutAgentOn,
      particleGuardOn: body.particleGuardOn,
    });
    return NextResponse.json({ source: "live", ...modes });
  } catch (err) {
    console.error(
      "[api/organiser/agent-modes] patch failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to update agent modes" }, { status: 500 });
  }
}
