import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { isGithubLive, watchPullsByAuthor } from "@/lib/github";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { autoSignGithubProofOnMerge } from "@/lib/proofs/auto-sign-on-merge";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";

/**
 * GET /api/tasks/[id]/watch-prs — poll GitHub for PRs by the assigned worker.
 * When a merged PR is found, records agentPrNumber / agentMergeSha and the
 * Dev agent auto-signs the structured receipt for both desks.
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
    let autoSign: Awaited<ReturnType<typeof autoSignGithubProofOnMerge>> | null =
      null;
    const merged = pulls.find((p) => p.merged && p.mergeCommitSha);
    const openBest = pulls.find((p) => p.state === "open");
    const pick = merged ?? openBest;

    if (pick) {
      const mergeSha = merged?.mergeCommitSha?.toLowerCase() ?? null;
      const nextPhase = mergeSha ? "pr_ready" : "agent_working";
      const next = await updateLiveTask(id, {
        agentPrNumber: pick.prNumber,
        agentMergeSha: mergeSha,
        agentPhase: nextPhase,
        marketStatus: "in_progress",
      });
      if (next) updated = next;

      const prChanged = pick.prNumber !== task.agentPrNumber;
      const mergeShaAppeared =
        Boolean(mergeSha) && mergeSha !== (task.agentMergeSha ?? "").toLowerCase();

      if (prChanged || mergeShaAppeared) {
        if (!mergeSha) {
          await createDeskNotification({
            audience: "organiser",
            kind: "agent",
            title: "Agent detected PR",
            body: `@${task.githubLogin} · PR #${pick.prNumber} on ${task.repo} (awaiting merge)`,
            taskId: id,
          });
          await createDeskNotification({
            audience: "worker",
            kind: "agent",
            title: "PR watched",
            body: `PR #${pick.prNumber} on ${task.repo}`,
            taskId: id,
          });
        }
      }

      /** Always try auto-sign when merge SHA is known (covers already-saved SHA). */
      if (mergeSha) {
        try {
          autoSign = await autoSignGithubProofOnMerge({
            taskId: id,
            prNumber: pick.prNumber,
            mergeCommitSha: mergeSha,
            source: "watch",
          });
          if (autoSign.task) updated = autoSign.task;
        } catch (err) {
          console.error(
            "[api/tasks/id/watch-prs] auto-sign failed",
            err instanceof Error ? err.message : "unknown",
          );
        }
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
      autoSign: autoSign
        ? {
            status: autoSign.status,
            reason: autoSign.status === "skipped" ? autoSign.reason : undefined,
            allHardFactsPass:
              autoSign.status === "signed" ? autoSign.allHardFactsPass : undefined,
            proof: autoSign.proof,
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
