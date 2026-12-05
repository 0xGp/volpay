import { NextResponse } from "next/server";
import { GithubApiError, isGithubLive, searchGithubUsers } from "@/lib/github";

/**
 * GET /api/github/users?q=
 * Searches GitHub users (live) or mock assignable fixtures.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const users = await searchGithubUsers(q);
    return NextResponse.json({
      source: isGithubLive() ? "live" : "fixture",
      users,
    });
  } catch (err) {
    if (err instanceof GithubApiError) {
      return NextResponse.json(
        { error: "GitHub upstream error", status: err.status },
        { status: 502 },
      );
    }
    console.error("[api/github/users] failed", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to search users" }, { status: 500 });
  }
}
