import { NextResponse } from "next/server";
import { GithubApiError, getPullSnapshot, isGithubLive } from "@/lib/github";

/**
 * GET /api/github/pulls/:owner/:repo/:number
 * Returns a normalized PR snapshot (live or fixture). Never echoes tokens.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ owner: string; repo: string; number: string }> },
) {
  try {
    const { owner, repo, number: numberRaw } = await context.params;
    const prNumber = Number(numberRaw);
    if (!owner || !repo || !Number.isFinite(prNumber) || prNumber < 1) {
      return NextResponse.json({ error: "Invalid owner, repo, or PR number" }, { status: 400 });
    }

    const fullName = `${owner}/${repo}`;
    const snapshot = await getPullSnapshot(fullName, prNumber);
    if (!snapshot) {
      return NextResponse.json(
        { error: "Pull request not found", source: isGithubLive() ? "live" : "fixture" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      source: isGithubLive() ? "live" : "fixture",
      pull: snapshot,
    });
  } catch (err) {
    if (err instanceof GithubApiError) {
      return NextResponse.json(
        { error: "GitHub upstream error", status: err.status },
        { status: err.status === 404 ? 404 : 502 },
      );
    }
    console.error("[api/github/pulls] failed", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to load pull request" }, { status: 500 });
  }
}
