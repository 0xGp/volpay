import { NextResponse } from "next/server";
import {
  buildGithubAuthorizeUrl,
  getGithubOAuthConfig,
  type GithubOAuthRole,
} from "@/lib/github/oauth";

/**
 * GET /api/github/oauth/start?role=worker|organiser
 * Redirects to GitHub authorize when OAuth is configured; else 503 with fixture hint.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roleRaw = searchParams.get("role") ?? "worker";
  const role: GithubOAuthRole =
    roleRaw === "organiser" ? "organiser" : "worker";

  const cfg = getGithubOAuthConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        error: "GitHub OAuth not configured",
        hint: "Set GITHUB_OAUTH_CLIENT_ID, GITHUB_OAUTH_CLIENT_SECRET, GITHUB_OAUTH_REDIRECT_URI — or use mock Connect in the UI",
        role,
      },
      { status: 503 },
    );
  }

  try {
    const url = buildGithubAuthorizeUrl(role);
    return NextResponse.redirect(url);
  } catch (err) {
    console.error(
      "[api/github/oauth/start] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Could not start OAuth" }, { status: 500 });
  }
}
