import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { listPendingClaims } from "@/lib/claims/claims";

/**
 * GET /api/claims — organiser inbox of pending market claims.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL not configured", claims: [] },
      { status: 503 },
    );
  }
  try {
    const claims = await listPendingClaims();
    return NextResponse.json({ source: "live", claims });
  } catch (err) {
    console.error(
      "[api/claims] list failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: "Failed to list claims", claims: [] },
      { status: 500 },
    );
  }
}
