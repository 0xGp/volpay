import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { acceptClaim } from "@/lib/claims/claims";

/**
 * POST /api/claims/[id]/accept — organiser accepts a claim and assigns the task.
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
    const result = await acceptClaim(id);
    return NextResponse.json({ source: "live", ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to accept claim";
    const status = message.includes("not found")
      ? 404
      : message.includes("not pending") || message.includes("already")
        ? 409
        : 500;
    console.error("[api/claims/id/accept]", message);
    return NextResponse.json({ error: message }, { status });
  }
}
