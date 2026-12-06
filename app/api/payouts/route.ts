import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import {
  listPayouts,
  listPayoutsForOrganiser,
} from "@/lib/payouts/payouts";

/**
 * GET /api/payouts — payout agent requests, newest first.
 * Query: `organiserEns` — when set, only that organiser's funded payouts.
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const organiserEns = new URL(request.url).searchParams
      .get("organiserEns")
      ?.trim()
      .toLowerCase();
    const payouts = organiserEns
      ? await listPayoutsForOrganiser(organiserEns)
      : await listPayouts();
    return NextResponse.json({ source: "live", payouts });
  } catch (err) {
    console.error(
      "[api/payouts] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load payouts" }, { status: 500 });
  }
}
