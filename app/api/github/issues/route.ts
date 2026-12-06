import { NextResponse } from "next/server";
import { createGithubIssue } from "@/lib/github/issues";
import { GithubApiError } from "@/lib/github/rest";
import { getGithubConnectSession } from "@/lib/github/session";
import { getGithubConfig } from "@/lib/github/config";

/**
 * POST /api/github/issues — create a live issue on the selected repo.
 * Prefers organiser OAuth token; falls back to GITHUB_TOKEN.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      repo?: string;
      title?: string;
      body?: string;
    };
    const repo = body.repo?.trim() ?? "";
    const title = body.title?.trim() ?? "";
    if (!repo.includes("/") || !title) {
      return NextResponse.json(
        { error: "repo (owner/name) and title are required" },
        { status: 400 },
      );
    }

    const session = await getGithubConnectSession();
    const oauthToken =
      session?.role === "organiser" ? session.accessToken : undefined;
    const envToken = getGithubConfig().token;
    if (!oauthToken && !envToken) {
      return NextResponse.json(
        {
          error:
            "Connect GitHub as organiser (repo scope) or set GITHUB_TOKEN to create issues",
        },
        { status: 401 },
      );
    }

    const issue = await createGithubIssue({
      repo,
      title,
      body: body.body,
      accessToken: oauthToken || undefined,
    });

    return NextResponse.json({
      source: oauthToken ? "oauth" : "token",
      issue,
    });
  } catch (err) {
    if (err instanceof GithubApiError) {
      return NextResponse.json(
        {
          error:
            err.status === 404
              ? "Repo not found or token lacks Issues write access"
              : "GitHub upstream error",
          status: err.status,
        },
        { status: 502 },
      );
    }
    console.error(
      "[api/github/issues] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create issue" },
      { status: 500 },
    );
  }
}
