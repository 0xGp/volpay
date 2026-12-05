import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getGithubConnectSession } from "@/lib/github/session";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import { listLiveGithubTasksForWorker } from "@/lib/tasks/tasks";
import {
  getWorkerByGithubLogin,
  markWorkerGithubConnected,
} from "@/lib/workers/workers";

/**
 * GET /api/workers/me — connected worker identity + their live GitHub tasks.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    if (!session || session.role !== "worker") {
      return NextResponse.json({
        source: "live",
        connected: false,
        worker: null,
        tasks: [],
      });
    }

    let worker = await getWorkerByGithubLogin(session.login);
    if (!worker || !worker.githubConnectedAt) {
      worker = await markWorkerGithubConnected({
        login: session.login,
        displayName: session.displayName,
        avatarUrl: session.avatarUrl,
      });
    }

    const ens = worker.ensName || payeeEnsFromGithubLogin(session.login);
    const tasks = await listLiveGithubTasksForWorker({
      workerEns: ens,
      githubLogin: session.login,
    });

    return NextResponse.json({
      source: "live",
      connected: true,
      worker: {
        ensName: worker.ensName,
        githubLogin: worker.githubLogin,
        displayName: worker.displayName,
        avatarUrl: worker.avatarUrl,
        payoutAddress: worker.payoutAddress,
        githubConnectedAt: worker.githubConnectedAt?.toISOString() ?? null,
        allowlisted: worker.allowlisted,
      },
      tasks,
    });
  } catch (err) {
    console.error(
      "[api/workers/me] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load worker" }, { status: 500 });
  }
}
