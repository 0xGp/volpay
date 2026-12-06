import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getAgentCapacity } from "@/lib/claims/capacity";
import { listClaimsForWorkerDetailed } from "@/lib/claims/claims";
import { resolveEnsName } from "@/lib/ens";
import { getGithubConnectSession } from "@/lib/github/session";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import {
  listLiveGithubTasksForWorker,
  listLiveMarketListings,
} from "@/lib/tasks/tasks";
import {
  getWorkerByGithubLogin,
  updateWorkerAgentProfile,
} from "@/lib/workers/workers";

/**
 * GET /api/workers/me — connected worker identity, assigned tasks, market, claims.
 * Does not upsert identity rows — OAuth callback / Connect link create those.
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
        market: [],
        claims: [],
      });
    }

    const worker = await getWorkerByGithubLogin(session.login);
    const ens =
      worker?.ensName || payeeEnsFromGithubLogin(session.login);
    const [tasks, market, claims, capacity, ensResolve] = await Promise.all([
      listLiveGithubTasksForWorker({
        workerEns: ens,
        githubLogin: session.login,
      }),
      listLiveMarketListings(),
      listClaimsForWorkerDetailed(session.login),
      getAgentCapacity(session.login),
      resolveEnsName(ens),
    ]);

    const payoutAddress = worker?.payoutAddress?.trim().toLowerCase() ?? null;
    const ensResolvedAddress = ensResolve.address?.trim().toLowerCase() ?? null;
    /** Balance / explorer should follow the on-chain payee (ENS), not only the linked wallet. */
    const balanceAddress = ensResolvedAddress ?? payoutAddress;
    const payeeMismatch = Boolean(
      ensResolvedAddress &&
        payoutAddress &&
        ensResolvedAddress !== payoutAddress,
    );

    return NextResponse.json({
      source: "live",
      connected: true,
      worker: worker
        ? {
            ensName: worker.ensName,
            githubLogin: worker.githubLogin,
            displayName: worker.displayName,
            avatarUrl: worker.avatarUrl,
            payoutAddress,
            ensResolvedAddress,
            balanceAddress,
            payeeMismatch,
            githubConnectedAt: worker.githubConnectedAt?.toISOString() ?? null,
            allowlisted: worker.allowlisted,
            skills: worker.skills,
            skillTags: worker.skillTags ?? [],
            portfolioUrl: worker.portfolioUrl,
            agentDescription: worker.agentDescription,
            agentOn: worker.agentOn,
          }
        : {
            ensName: ens,
            githubLogin: session.login,
            displayName: session.displayName,
            avatarUrl: session.avatarUrl,
            payoutAddress: null,
            ensResolvedAddress,
            balanceAddress,
            payeeMismatch: false,
            githubConnectedAt: null,
            allowlisted: false,
            skills: null,
            skillTags: [],
            portfolioUrl: null,
            agentDescription: null,
            agentOn: false,
          },
      tasks,
      market,
      claims,
      capacity,
    });
  } catch (err) {
    console.error(
      "[api/workers/me] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load worker" }, { status: 500 });
  }
}

/**
 * PATCH /api/workers/me — update agent profile (skills / portfolio / description / on-off).
 */
export async function PATCH(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    if (!session || session.role !== "worker") {
      return NextResponse.json(
        { error: "Connect GitHub as a worker first" },
        { status: 401 },
      );
    }
    const body = (await request.json()) as {
      skills?: string | null;
      skillTags?: string[] | null;
      portfolioUrl?: string | null;
      agentDescription?: string | null;
      agentOn?: boolean;
    };
    if (body.agentOn !== undefined && typeof body.agentOn !== "boolean") {
      return NextResponse.json({ error: "agentOn must be true or false" }, { status: 400 });
    }
    const row = await updateWorkerAgentProfile(session.login, {
      skills: body.skills,
      skillTags: body.skillTags,
      portfolioUrl: body.portfolioUrl,
      agentDescription: body.agentDescription,
      agentOn: body.agentOn,
    });
    return NextResponse.json({
      source: "live",
      worker: {
        ensName: row.ensName,
        githubLogin: row.githubLogin,
        displayName: row.displayName,
        avatarUrl: row.avatarUrl,
        payoutAddress: row.payoutAddress,
        skills: row.skills,
        skillTags: row.skillTags ?? [],
        portfolioUrl: row.portfolioUrl,
        agentDescription: row.agentDescription,
        agentOn: row.agentOn,
      },
    });
  } catch (err) {
    console.error(
      "[api/workers/me] patch failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile" },
      { status: 500 },
    );
  }
}
