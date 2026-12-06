import { NextResponse } from "next/server";
import { createGithubIssue } from "@/lib/github/issues";
import { parseRepoFullName } from "@/lib/github/config";
import { GithubApiError } from "@/lib/github/rest";
import { getGithubConnectSession } from "@/lib/github/session";

/**
 * Probes whether the organiser OAuth token can read the repo.
 */
async function probeRepoAccess(
  token: string,
  owner: string,
  name: string,
): Promise<{ ok: boolean; status: number; message: string | null }> {
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${name}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "volpay-hackathon",
      },
      cache: "no-store",
    });
    let message: string | null = null;
    if (!res.ok) {
      try {
        const body = (await res.json()) as { message?: string };
        message = body.message?.trim().slice(0, 200) ?? null;
      } catch {
        message = null;
      }
    }
    return { ok: res.ok, status: res.status, message };
  } catch {
    return { ok: false, status: 0, message: "network error" };
  }
}

/**
 * GET /api/github/issues?repo=owner/name — organiser OAuth health (no GITHUB_TOKEN).
 */
export async function GET(request: Request) {
  const repo = new URL(request.url).searchParams.get("repo")?.trim() ?? "";
  if (!repo.includes("/")) {
    return NextResponse.json(
      { error: "repo query (owner/name) is required" },
      { status: 400 },
    );
  }
  let owner: string;
  let name: string;
  try {
    ({ owner, name } = parseRepoFullName(repo));
  } catch {
    return NextResponse.json({ error: "Invalid repo" }, { status: 400 });
  }

  const session = await getGithubConnectSession();
  const oauth =
    session?.role === "organiser" ? session.accessToken?.trim() || null : null;

  const oauthProbe = oauth
    ? await probeRepoAccess(oauth, owner, name)
    : null;

  return NextResponse.json({
    repo: `${owner}/${name}`,
    organiserConnected: Boolean(session?.role === "organiser"),
    oauth: oauth
      ? { present: true, ...oauthProbe }
      : {
          present: false,
          ok: false,
          status: 0,
          message: "Connect GitHub as organiser (OAuth) to create issues",
        },
    canCreate: Boolean(oauthProbe?.ok),
  });
}

/**
 * POST /api/github/issues — create issue as the connected organiser (OAuth only).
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
      session?.role === "organiser" ? session.accessToken?.trim() : undefined;
    if (!oauthToken) {
      return NextResponse.json(
        {
          error:
            "Connect GitHub as organiser to create issues. Log out and Connect again if your session expired.",
        },
        { status: 401 },
      );
    }

    const issue = await createGithubIssue({
      repo,
      title,
      body: body.body,
      accessToken: oauthToken,
    });

    return NextResponse.json({
      source: "oauth",
      issue,
      login: session?.login ?? null,
    });
  } catch (err) {
    if (err instanceof GithubApiError) {
      const permissionHint =
        err.status === 401
          ? "Organiser GitHub session expired — Log out and Connect again"
          : err.status === 403 || err.status === 404
            ? `${err.message || "No Issues write access on this repo"} — use a repo you can write, or reconnect organiser GitHub`
            : err.message || "GitHub upstream error";
      return NextResponse.json(
        {
          error: permissionHint,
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
