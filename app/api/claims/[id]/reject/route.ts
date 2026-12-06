import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { rejectClaim } from "@/lib/claims/claims";

/**
 * POST /api/claims/[id]/reject — organiser declines a pending claim.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const { id } = await context.params;
  try {
    const claim = await rejectClaim(id);
    return NextResponse.json({ source: "live", claim });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reject claim";
    const status = message.includes("not found")
      ? 404
      : message.includes("not pending")
        ? 409
        : 500;
    console.error("[api/claims/id/reject]", message);
    return NextResponse.json({ error: message }, { status });
  }
}
