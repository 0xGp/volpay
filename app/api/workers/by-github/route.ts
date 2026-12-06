import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { getGithubConnectSession } from "@/lib/github/session";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import { resolveEnsName } from "@/lib/ens";
import { getWorkerByGithubLogin } from "@/lib/workers/workers";

/**
 * GET /api/workers/by-github?login=
 * Organiser lookup: linked payout address for a GitHub login (for on-chain ENS write).
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    if (!session || session.role !== "organiser") {
      return NextResponse.json({ error: "Organiser Connect required" }, { status: 401 });
    }
    const login = new URL(request.url).searchParams.get("login")?.trim().replace(/^@/, "");
    if (!login) {
      return NextResponse.json({ error: "login query is required" }, { status: 400 });
    }

    const row = await getWorkerByGithubLogin(login);
    const ensName = row?.ensName || payeeEnsFromGithubLogin(login);
    let onChain: string | null = null;
    const resolved = await resolveEnsName(ensName);
    onChain = resolved.address;

    return NextResponse.json({
      source: "live",
      githubLogin: login,
      ensName,
      payoutAddress: row?.payoutAddress ?? null,
      onChainAddress: onChain,
      linked: Boolean(row?.payoutAddress),
    });
  } catch (err) {
    console.error(
      "[api/workers/by-github] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load worker" }, { status: 500 });
  }
}
