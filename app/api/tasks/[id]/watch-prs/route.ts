import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { isGithubLive, watchPullsByAuthor } from "@/lib/github";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";

/**
 * GET /api/tasks/[id]/watch-prs — poll GitHub for PRs by the assigned worker.
 * When a merged PR is found, records agentPrNumber / agentMergeSha on the task.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const { id } = await context.params;
  try {
    const task = await getLiveTask(id);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    if (!task.workerEns || !task.githubLogin) {
      return NextResponse.json(
        { error: "Task is not assigned yet", pulls: [], task },
        { status: 409 },
      );
    }
    if (!task.repo) {
      return NextResponse.json(
        { error: "Task has no repo", pulls: [], task },
        { status: 400 },
      );
    }
    if (!isGithubLive()) {
      return NextResponse.json({
        source: "fixture",
        pulls: [],
        task,
        hint: "Set GITHUB_TOKEN for live PR watch",
      });
    }

    const pulls = await watchPullsByAuthor({
      repo: task.repo,
      authorLogin: task.githubLogin,
      issue: task.issue,
    });

    let updated = task;
    const merged = pulls.find((p) => p.merged && p.mergeCommitSha);
    const openBest = pulls.find((p) => p.state === "open");
    const pick = merged ?? openBest;

    if (pick) {
      const nextPhase = merged ? "pr_ready" : "agent_working";
      const next = await updateLiveTask(id, {
        agentPrNumber: pick.prNumber,
        agentMergeSha: merged?.mergeCommitSha ?? null,
        agentPhase: nextPhase,
        marketStatus: "in_progress",
      });
      if (next) updated = next;

      if (
        pick.prNumber !== task.agentPrNumber ||
        (merged?.mergeCommitSha && merged.mergeCommitSha !== task.agentMergeSha)
      ) {
        await createDeskNotification({
          audience: "organiser",
          kind: "agent",
          title: merged ? "Agent detected merged PR" : "Agent detected PR",
          body: `@${task.githubLogin} · PR #${pick.prNumber} on ${task.repo}`,
          taskId: id,
        });
        await createDeskNotification({
          audience: "worker",
          kind: "agent",
          title: merged ? "PR merged — submit proof" : "PR watched",
          body: `PR #${pick.prNumber} on ${task.repo}`,
          taskId: id,
        });
      }
    }

    return NextResponse.json({
      source: "live",
      pulls,
      task: updated,
      detected: pick
        ? {
            prNumber: pick.prNumber,
            merged: Boolean(merged),
            mergeCommitSha: merged?.mergeCommitSha ?? null,
          }
        : null,
    });
  } catch (err) {
    console.error(
      "[api/tasks/id/watch-prs]",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Watch failed" },
      { status: 500 },
    );
  }
}
