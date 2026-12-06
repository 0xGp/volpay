import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import {
  listDeskNotifications,
  markAllDeskNotificationsRead,
} from "@/lib/notifications/notifications";

/**
 * Reads organiser or worker from the query string.
 * Inputs: request URL. Output: audience, or null when it is missing or unknown.
 */
function audienceFrom(request: Request): "organiser" | "worker" | null {
  const audienceRaw = new URL(request.url).searchParams.get("audience");
  if (audienceRaw === "organiser" || audienceRaw === "worker") return audienceRaw;
  return null;
}

/**
 * GET /api/notifications?audience=organiser|worker — live desk inbox.
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const audience = audienceFrom(request);
    if (!audience) {
      return NextResponse.json(
        { error: "audience must be organiser or worker" },
        { status: 400 },
      );
    }
    const notifications = await listDeskNotifications(audience);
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

/**
 * POST /api/notifications?audience=organiser|worker — mark every note read.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const audience = audienceFrom(request);
    if (!audience) {
      return NextResponse.json(
        { error: "audience must be organiser or worker" },
        { status: 400 },
      );
    }
    const updated = await markAllDeskNotificationsRead(audience);
    return NextResponse.json({ source: "live", updated });
  } catch (err) {
    console.error(
      "[api/notifications] mark read failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to mark notifications read" },
      { status: 500 },
    );
  }
}
