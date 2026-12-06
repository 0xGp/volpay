import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getGithubConnectSession } from "@/lib/github/session";
import { createDeskNotification } from "@/lib/notifications/notifications";
import {
  createLiveTask,
  listLiveMarketListings,
  listLiveTasks,
} from "@/lib/tasks/tasks";
import { normalizeMarketTags } from "@/lib/market/tags";
import { getWorkerByGithubLogin, liveExclusiveGithubEnsConflict } from "@/lib/workers/workers";
import type { ProofType } from "@/lib/mock/data";

/**
 * GET /api/tasks — live task board. `?market=listed` returns open market listings only.
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL not configured", tasks: [] },
      { status: 503 },
    );
  }
  try {
    const market = new URL(request.url).searchParams.get("market");
    const tasks =
      market === "listed"
        ? await listLiveMarketListings()
        : await listLiveTasks();
    return NextResponse.json({ source: "live", tasks });
  } catch (err) {
    console.error(
      "[api/tasks] list failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: "Failed to list tasks", tasks: [] },
      { status: 500 },
    );
  }
}

/**
 * POST /api/tasks — create market listing (no assignee) or directly assigned task.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL not configured" },
      { status: 503 },
    );
  }
  try {
    const body = (await request.json()) as {
      title?: string;
      checklist?: string[];
      bountyUsd?: number;
      proofType?: ProofType;
      workerEns?: string;
      githubLogin?: string;
      repo?: string;
      issue?: string;
      tags?: string[];
    };

    const session = await getGithubConnectSession();
    if (!session || session.role !== "organiser") {
      return NextResponse.json(
        { error: "Connect as an organiser before listing a bounty" },
        { status: 401 },
      );
    }
    const organiser = await getWorkerByGithubLogin(session.login);
    const organiserEns = organiser?.ensName?.trim().toLowerCase() ?? "";
    if (!organiserEns || !organiser?.payoutAddress) {
      return NextResponse.json(
        {
          error:
            "Link your wallet ENS before listing. A bounty can only be paid from your own fund.",
        },
        { status: 400 },
      );
    }

    const title = body.title?.trim() ?? "";
    const checklist = Array.isArray(body.checklist)
      ? body.checklist.map((l) => String(l).trim()).filter(Boolean)
      : [];
    const bountyUsd = Number(body.bountyUsd);
    const proofType = body.proofType ?? "github_security_pr";

    if (!title || checklist.length === 0 || !Number.isFinite(bountyUsd)) {
      return NextResponse.json(
        { error: "title, checklist, and bountyUsd are required" },
        { status: 400 },
      );
    }
    if (proofType !== "github_security_pr" && proofType !== "signed_check_in") {
      return NextResponse.json({ error: "Invalid proofType" }, { status: 400 });
    }
    if (proofType === "github_security_pr" && !body.repo?.trim()) {
      return NextResponse.json(
        { error: "repo is required for github_security_pr" },
        { status: 400 },
      );
    }

    const tags = normalizeMarketTags(body.tags ?? []);
    if (!body.workerEns && !body.githubLogin && tags.length === 0) {
      return NextResponse.json(
        { error: "Add 1–3 market tags so worker agents can match" },
        { status: 400 },
      );
    }

    if (body.githubLogin && body.workerEns) {
      const conflict = await liveExclusiveGithubEnsConflict(
        body.githubLogin,
        body.workerEns,
      );
      if (conflict) {
        return NextResponse.json({ error: conflict }, { status: 409 });
      }
    }

    const task = await createLiveTask({
      title,
      checklist,
      bountyUsd,
      proofType,
      workerEns: body.workerEns,
      githubLogin: body.githubLogin,
      repo: body.repo,
      issue: body.issue,
      organiserEns,
      tags,
    });

    if (task.marketStatus === "listed") {
      await createDeskNotification({
        audience: "worker",
        kind: "assignment",
        title: "New market listing",
        body: `“${task.title}” · $${task.bountyUsd}${task.repo ? ` · ${task.repo}` : ""}`,
        taskId: task.id,
      });
    } else if (task.workerEns) {
      await createDeskNotification({
        audience: "worker",
        kind: "assignment",
        title: "Task assigned",
        body: `“${task.title}” → ${task.workerEns}`,
        taskId: task.id,
      });
    }

    return NextResponse.json({ source: "live", task }, { status: 201 });
  } catch (err) {
    console.error(
      "[api/tasks] create failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create task" },
      { status: 500 },
    );
  }
}
