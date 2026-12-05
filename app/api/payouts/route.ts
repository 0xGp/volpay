import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { listPayouts } from "@/lib/payouts/payouts";

/**
 * GET /api/payouts — payout agent requests, newest first.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const payouts = await listPayouts();
    return NextResponse.json({ source: "live", payouts });
  } catch (err) {
    console.error(
      "[api/payouts] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load payouts" }, { status: 500 });
  }
}
