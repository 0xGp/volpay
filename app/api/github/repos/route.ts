import { NextResponse } from "next/server";
import { resolveImportableRepos } from "@/lib/github/repos";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * GET /api/github/repos
 * Organiser OAuth (or GITHUB_TOKEN) lists importable repos. Never returns an empty
 * live failure without fixture rows so create-task can still import.
 */
export async function GET() {
  try {
    const session = await getGithubConnectSession();
    const organiser =
      session?.role === "organiser"
        ? {
            oauthToken: session.accessToken ?? null,
            login: session.login,
          }
        : { oauthToken: null, login: session?.login ?? null };

    const result = await resolveImportableRepos(organiser);
    return NextResponse.json(result);
  } catch (err) {
    console.error(
      "[api/github/repos] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to list repos" }, { status: 500 });
  }
}
