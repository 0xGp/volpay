import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getPullSnapshot, isGithubLive, parseRepoFullName } from "@/lib/github";
import { GithubApiError } from "@/lib/github/rest";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { autoSignGithubProofOnMerge } from "@/lib/proofs/auto-sign-on-merge";
import { getLiveTask, updateLiveTask } from "@/lib/tasks/tasks";

/**
 * POST /api/tasks/[id]/pr — worker enters PR #; server looks up merge SHA live and saves.
 * Dev agent then auto-signs the structured receipt for worker + organiser desks.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const { id } = await context.params;
  try {
    const body = (await request.json()) as { prNumber?: number | string };
    const prNumber = Number(body.prNumber);
    if (!Number.isInteger(prNumber) || prNumber < 1) {
      return NextResponse.json(
        { error: "prNumber must be a positive integer" },
        { status: 400 },
      );
    }

    const task = await getLiveTask(id);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    if (!task.repo?.includes("/")) {
      return NextResponse.json(
        { error: "Task has no repo to look up the PR" },
        { status: 400 },
      );
    }

    const snapshot = await getPullSnapshot(task.repo, prNumber);
    if (!snapshot) {
      return NextResponse.json(
        {
          error: "Pull request not found",
          source: isGithubLive() ? "live" : "fixture",
        },
        { status: 404 },
      );
    }
    if (!snapshot.merged) {
      return NextResponse.json(
        {
          error: "PR is not merged yet — merge it on GitHub first",
          source: isGithubLive() ? "live" : "fixture",
          pull: snapshot,
        },
        { status: 409 },
      );
    }
    if (!snapshot.mergeCommitSha || !/^[0-9a-f]{40}$/i.test(snapshot.mergeCommitSha)) {
      return NextResponse.json(
        { error: "Merged PR has no merge commit SHA yet" },
        { status: 409 },
      );
    }

    if (task.issue) {
      const issueKey = task.issue.trim().toLowerCase();
      const linked = snapshot.linkedIssues.map((i) => i.toLowerCase());
      if (linked.length > 0 && !linked.includes(issueKey)) {
        // Soft warn only — still allow save; hard facts catch on submit.
      }
    }

    const sha = snapshot.mergeCommitSha.toLowerCase();
    let updated = await updateLiveTask(id, {
      agentPrNumber: prNumber,
      agentMergeSha: sha,
      agentPhase: "pr_ready",
      status: "open",
    });

    await createDeskNotification({
      audience: "organiser",
      kind: "proof",
      title: "Worker recorded merged PR",
      body: `${task.title} · PR #${prNumber} · ${sha.slice(0, 8)}… · ${task.workerEns}`,
      taskId: task.id,
    });

    let autoSign: Awaited<ReturnType<typeof autoSignGithubProofOnMerge>> | null =
      null;
    try {
      autoSign = await autoSignGithubProofOnMerge({
        taskId: id,
        prNumber,
        mergeCommitSha: sha,
        source: "manual_pr",
      });
      if (autoSign.task) updated = autoSign.task;
    } catch (err) {
      console.error(
        "[api/tasks/id/pr] auto-sign failed",
        err instanceof Error ? err.message : "unknown",
      );
    }

    return NextResponse.json({
      source: isGithubLive() ? "live" : "fixture",
      task: updated,
      pull: snapshot,
      repoParts: parseRepoFullName(task.repo),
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
    if (err instanceof GithubApiError) {
      return NextResponse.json(
        { error: "GitHub upstream error", status: err.status },
        { status: err.status === 404 ? 404 : 502 },
      );
    }
    console.error(
      "[api/tasks/id/pr] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record PR" },
      { status: 500 },
    );
  }
}
