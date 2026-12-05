import { NextResponse } from "next/server";
import {
  exchangeGithubOAuthCode,
  fetchGithubOAuthUser,
  type GithubOAuthRole,
} from "@/lib/github/oauth";
import { setGithubConnectSession } from "@/lib/github/session";

/**
 * GET /api/github/callback?code=&state=
 * Completes OAuth, stores login cookie, redirects to worker or organiser desk.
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
    await setGithubConnectSession({
      role,
      login: user.login,
      avatarUrl: user.avatarUrl,
      connectedAt: new Date().toISOString(),
    });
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
