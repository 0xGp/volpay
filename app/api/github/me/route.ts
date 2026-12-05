import { NextResponse } from "next/server";
import { getGithubOAuthConfig } from "@/lib/github/oauth";
import {
  clearGithubConnectSession,
  getGithubConnectSession,
  toPublicGithubSession,
} from "@/lib/github/session";
import { getGithubConfig, isGithubLive } from "@/lib/github/config";

/**
 * GET /api/github/me — current Connect session + mode flags (no secrets / no token).
 * DELETE /api/github/me — clear Connect cookie.
 */
export async function GET() {
  const session = await getGithubConnectSession();
  const oauth = getGithubOAuthConfig();
  const cfg = getGithubConfig();
  return NextResponse.json({
    connected: Boolean(session),
    session: session ? toPublicGithubSession(session) : null,
    canListRepos: Boolean(session?.role === "organiser" && session.accessToken),
    oauthConfigured: oauth.configured,
    hardFactsMode: isGithubLive() ? "live" : "fixture",
    defaultRepo: `${cfg.defaultOwner}/${cfg.defaultRepo}`,
  });
}

/**
 * Clears the GitHub connect cookie.
 */
export async function DELETE() {
  await clearGithubConnectSession();
  return NextResponse.json({ ok: true });
}
