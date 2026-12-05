import { NextResponse } from "next/server";
import { GithubApiError } from "@/lib/github/rest";
import {
  listFixtureImportRepos,
  listReposForAccessToken,
} from "@/lib/github/repos";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * GET /api/github/repos
 * Organiser OAuth: lists repos they can access. Else returns fixture import list.
 */
export async function GET() {
  try {
    const session = await getGithubConnectSession();
    if (session?.role === "organiser" && session.accessToken) {
      const repos = await listReposForAccessToken(session.accessToken);
      return NextResponse.json({
        source: "live",
        login: session.login,
        repos,
      });
    }

    return NextResponse.json({
      source: "fixture",
      login: session?.login ?? null,
      repos: listFixtureImportRepos(),
      hint:
        session?.role === "organiser"
          ? "Reconnect GitHub as organiser to list your live repos"
          : "Connect GitHub on the organiser desk to import your repos",
    });
  } catch (err) {
    if (err instanceof GithubApiError) {
      return NextResponse.json(
        { error: "GitHub upstream error", status: err.status },
        { status: 502 },
      );
    }
    console.error(
      "[api/github/repos] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to list repos" }, { status: 500 });
  }
}
