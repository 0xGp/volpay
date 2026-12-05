import { NextResponse } from "next/server";
import {
  exchangeGithubOAuthCode,
  fetchGithubOAuthUser,
  type GithubOAuthRole,
} from "@/lib/github/oauth";
import { setGithubConnectSession } from "@/lib/github/session";
import { isDatabaseConfigured } from "@/lib/db";
import { markWorkerGithubConnected } from "@/lib/workers/workers";

/**
 * GET /api/github/callback?code=&state=
 * Completes OAuth, stores login cookie, persists worker identity when DB is live.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const role: GithubOAuthRole = state === "organiser" ? "organiser" : "worker";
  const desk = role === "organiser" ? "/organiser" : "/worker";

  if (!code) {
    return NextResponse.redirect(
      `${origin}${desk}?github=error&reason=missing_code`,
    );
  }

  try {
    const token = await exchangeGithubOAuthCode(code);
    const user = await fetchGithubOAuthUser(token);
    const displayName = user.name?.trim() || user.login;
    await setGithubConnectSession({
      role,
      login: user.login,
      displayName,
      avatarUrl: user.avatarUrl,
      connectedAt: new Date().toISOString(),
      // Organiser needs token to list/import repos; worker does not.
      accessToken: role === "organiser" ? token : undefined,
    });

    if (role === "worker" && isDatabaseConfigured()) {
      try {
        await markWorkerGithubConnected({
          login: user.login,
          displayName,
          avatarUrl: user.avatarUrl,
        });
      } catch (dbErr) {
        console.error(
          "[api/github/callback] worker db upsert failed",
          dbErr instanceof Error ? dbErr.message : "unknown",
        );
      }
    }

    return NextResponse.redirect(
      `${origin}${desk}?github=connected&login=${encodeURIComponent(user.login)}`,
    );
  } catch (err) {
    console.error(
      "[api/github/callback] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.redirect(`${origin}${desk}?github=error&reason=oauth`);
  }
}
