import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { lookupEnsNameForAddress, resolveEnsName } from "@/lib/ens";
import {
  clearGithubConnectSession,
  getGithubConnectSession,
  toPublicGithubSession,
} from "@/lib/github/session";
import {
  clearIdentityForGithubLogin,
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
 * POST /api/identity/link — bind connected GitHub to wallet.
 * Organiser: reverse-resolves primary ENS on the wallet (required).
 * Worker: no personal ENS — uses org payee `{github}.{parent}` + their wallet as payout address.
 * Body: { walletAddress: "0x…" }.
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
    };
    const walletAddress = body.walletAddress?.trim();
    if (!walletAddress) {
      return NextResponse.json(
        { error: "walletAddress is required" },
        { status: 400 },
      );
    }

    let ensName: string | undefined;
    let ensSource: "wallet" | "generated" = "generated";

    if (session.role === "organiser") {
      const reverse = await lookupEnsNameForAddress(walletAddress);
      if (!reverse.name) {
        return NextResponse.json(
          {
            error:
              reverse.error ??
              "No ENS name on this wallet — set a primary name on Sepolia, then link again",
            reverse,
          },
          { status: 400 },
        );
      }
      ensName = reverse.name;
      ensSource = "wallet";
    }
    // Worker: ensName left undefined → linkGithubWalletEns generates `{login}.{parent}`.

    const identity = await linkGithubWalletEns({
      githubLogin: session.login,
      displayName: session.displayName,
      avatarUrl: session.avatarUrl,
      walletAddress,
      ensName,
      replaceExisting: true,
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

/**
 * DELETE /api/identity/link — clear the exclusive identity link and GitHub Connect session.
 * Used for organiser reset before re-linking wallet ENS → GitHub.
 */
export async function DELETE() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const session = await getGithubConnectSession();
    let clearedIdentity = false;
    if (session?.login) {
      clearedIdentity = await clearIdentityForGithubLogin(session.login);
    }
    await clearGithubConnectSession();
    return NextResponse.json({
      ok: true,
      clearedIdentity,
      clearedGithubSession: true,
    });
  } catch (err) {
    console.error(
      "[api/identity/link] delete failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to clear identity" }, { status: 500 });
  }
}
