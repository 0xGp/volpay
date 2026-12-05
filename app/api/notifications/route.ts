import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { listDeskNotifications } from "@/lib/notifications/notifications";

/**
 * GET /api/notifications?audience=organiser|worker — live desk inbox.
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const audienceRaw = searchParams.get("audience");
    if (audienceRaw !== "organiser" && audienceRaw !== "worker") {
      return NextResponse.json(
        { error: "audience must be organiser or worker" },
        { status: 400 },
      );
    }
    const notifications = await listDeskNotifications(audienceRaw);
    return NextResponse.json({ source: "live", notifications });
  } catch (err) {
    console.error(
      "[api/notifications] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list notifications" },
      { status: 500 },
    );
  }
}
