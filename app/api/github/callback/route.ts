import { NextResponse } from "next/server";
import {
  exchangeGithubOAuthCode,
  fetchGithubOAuthUser,
} from "@/lib/github/oauth";
import {
  buildGithubOauthReturnPath,
  parseGithubOauthState,
} from "@/lib/github/oauth-state";
import { setGithubConnectSession } from "@/lib/github/session";
import { isDatabaseConfigured } from "@/lib/db";
import { markWorkerGithubConnected } from "@/lib/workers/workers";

/**
 * GET /api/github/callback?code=&state=
 * Completes OAuth, stores login cookie, persists worker identity when DB is live.
 * When state includes `:connect`, redirects back with `connect=1` so the modal reopens.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const { role, connectModal } = parseGithubOauthState(searchParams.get("state"));

  if (!code) {
    return NextResponse.redirect(
      `${origin}${buildGithubOauthReturnPath({
        role,
        connectModal,
        status: "error",
        reason: "missing_code",
      })}`,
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
      `${origin}${buildGithubOauthReturnPath({
        role,
        connectModal,
        status: "connected",
        login: user.login,
      })}`,
    );
  } catch (err) {
    console.error(
      "[api/github/callback] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.redirect(
      `${origin}${buildGithubOauthReturnPath({
        role,
        connectModal,
        status: "error",
        reason: "oauth",
      })}`,
    );
  }
}
