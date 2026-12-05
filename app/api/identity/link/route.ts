import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { lookupEnsNameForAddress, resolveEnsName } from "@/lib/ens";
import { getGithubConnectSession, toPublicGithubSession } from "@/lib/github/session";
import {
  getWorkerByGithubLogin,
  linkGithubWalletEns,
  workerToLinkedIdentity,
} from "@/lib/workers/workers";

/**
 * GET /api/identity/link — current GitHub session + linked ENS/wallet if any.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    if (!session) {
      return NextResponse.json({
        source: "live",
        github: null,
        identity: null,
        step: "connect_github" as const,
      });
    }
    const row = await getWorkerByGithubLogin(session.login);
    let onChain: string | null = null;
    if (row?.ensName) {
      const resolved = await resolveEnsName(row.ensName);
      onChain = resolved.address;
    }
    const identity = row ? workerToLinkedIdentity(row, onChain) : null;
    const step = !identity?.payoutAddress
      ? ("connect_wallet" as const)
      : ("linked" as const);
    return NextResponse.json({
      source: "live",
      github: toPublicGithubSession(session),
      identity,
      step,
    });
  } catch (err) {
    console.error(
      "[api/identity/link] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load identity" }, { status: 500 });
  }
}

/**
 * POST /api/identity/link — bind connected GitHub to wallet + ENS.
 * Organiser: prefers the wallet's primary Sepolia ENS (reverse resolve); falls back to generated.
 * Worker: always `{github}.{parent}`.
 * Body: { walletAddress: "0x…", ensName?: string }.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    if (!session) {
      return NextResponse.json(
        { error: "Connect GitHub first" },
        { status: 401 },
      );
    }
    const body = (await request.json()) as {
      walletAddress?: string;
      ensName?: string;
    };
    const walletAddress = body.walletAddress?.trim();
    if (!walletAddress) {
      return NextResponse.json(
        { error: "walletAddress is required" },
        { status: 400 },
      );
    }

    let ensName = body.ensName?.trim() || undefined;
    let ensSource: "wallet" | "generated" | "body" = ensName ? "body" : "generated";

    if (session.role === "organiser" && !ensName) {
      const reverse = await lookupEnsNameForAddress(walletAddress);
      if (reverse.name) {
        ensName = reverse.name;
        ensSource = "wallet";
      }
    }

    const identity = await linkGithubWalletEns({
      githubLogin: session.login,
      displayName: session.displayName,
      avatarUrl: session.avatarUrl,
      walletAddress,
      ensName,
    });

    const onChain = await resolveEnsName(identity.ensName);
    return NextResponse.json(
      {
        source: "live",
        identity: { ...identity, onChainAddress: onChain.address },
        resolve: onChain,
        ensSource,
        step: "linked" as const,
      },
      { status: 201 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to link identity";
    const status =
      message.includes("already") || message.includes("Connect") ? 409 : 400;
    console.error("[api/identity/link] post failed", message);
    return NextResponse.json({ error: message }, { status });
  }
}
