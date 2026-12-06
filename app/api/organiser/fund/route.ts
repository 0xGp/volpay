import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { isDatabaseConfigured } from "@/lib/db";
import { getGithubConnectSession } from "@/lib/github/session";
import { creditOrganiserDeposit, readOrganiserFund } from "@/lib/payouts/funds";
import { verifyDepositOnSepolia } from "@/lib/payouts/verify-deposit";
import { fetchLiveWalletBalance } from "@/lib/wallet/balance";
import { getWorkerByGithubLogin } from "@/lib/workers/workers";

/**
 * Reads the shared treasury and payout token from env.
 * Inputs: process env. Output: addresses, RPC, decimals, or a missing-field message.
 * Errors: none. Never returns secret keys.
 */
function fundChain():
  | { ok: true; rpcUrl: string; treasury: string; token: string; decimals: number }
  | { ok: false; error: string } {
  const rpcUrl = process.env.SEPOLIA_RPC_URL?.trim() ?? "";
  const treasury = (
    process.env.BLOXCHAIN_ACCOUNT_ADDRESS ||
    process.env.NEXT_PUBLIC_BLOXCHAIN_ACCOUNT_ADDRESS ||
    ""
  ).trim();
  const token = (
    process.env.PAYOUT_TOKEN_ADDRESS ||
    process.env.NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS ||
    ""
  ).trim();
  const decimals = Number(process.env.PAYOUT_TOKEN_DECIMALS || "6");
  if (!rpcUrl || !isAddress(treasury) || !isAddress(token) || !Number.isInteger(decimals)) {
    return {
      ok: false,
      error:
        "The Particle account and payout token are not set yet, so a deposit cannot be credited.",
    };
  }
  return { ok: true, rpcUrl, treasury, token, decimals };
}

/**
 * Loads the linked organiser for this session.
 * Inputs: none. Output: ENS and wallet, or a response to return.
 * Errors: none beyond the response.
 */
async function linkedOrganiser(): Promise<
  | { ensName: string; payoutAddress: string }
  | { response: NextResponse }
> {
  const session = await getGithubConnectSession();
  if (!session || session.role !== "organiser") {
    return {
      response: NextResponse.json(
        { error: "Connect as an organiser first" },
        { status: 401 },
      ),
    };
  }
  const row = await getWorkerByGithubLogin(session.login);
  const ensName = row?.ensName?.trim().toLowerCase() ?? "";
  const payoutAddress = row?.payoutAddress?.trim() ?? "";
  if (!ensName || !isAddress(payoutAddress)) {
    return {
      response: NextResponse.json(
        { error: "Link your wallet ENS before funding a bounty." },
        { status: 400 },
      ),
    };
  }
  return { ensName, payoutAddress };
}

/**
 * GET /api/organiser/fund — Particle account balance plus this organiser's credited dollars.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const organiser = await linkedOrganiser();
    if ("response" in organiser) return organiser.response;
    const chain = fundChain();
    const fund = await readOrganiserFund(organiser.ensName);
    const treasuryBalance = chain.ok
      ? await fetchLiveWalletBalance(chain.treasury)
      : null;
    return NextResponse.json({
      source: "live",
      fund,
      treasury: chain.ok
        ? {
            address: chain.treasury,
            token: treasuryBalance?.token
              ? {
                  symbol: treasuryBalance.token.symbol,
                  decimals: treasuryBalance.token.decimals,
                  formatted: treasuryBalance.token.formatted,
                  raw: treasuryBalance.token.raw,
                }
              : null,
            source: treasuryBalance?.source ?? "unavailable",
            error: treasuryBalance?.error,
          }
        : {
            address: null,
            token: null,
            source: "unavailable",
            error: chain.error,
          },
    });
  } catch (err) {
    console.error(
      "[api/organiser/fund] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load your fund" }, { status: 500 });
  }
}

/**
 * POST /api/organiser/fund — credit a Sepolia transfer from this organiser's wallet.
 * Body: { txHash }. Dollars are read from the Transfer log on chain.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const organiser = await linkedOrganiser();
    if ("response" in organiser) return organiser.response;
    const chain = fundChain();
    if (!chain.ok) {
      return NextResponse.json({ error: chain.error }, { status: 400 });
    }
    const body = (await request.json()) as { txHash?: string };
    const checked = await verifyDepositOnSepolia({
      txHash: body.txHash?.trim() ?? "",
      from: organiser.payoutAddress,
      token: chain.token,
      treasury: chain.treasury,
      rpcUrl: chain.rpcUrl,
      decimals: chain.decimals,
    });
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: 400 });
    }
    const fund = await creditOrganiserDeposit({
      organiserEns: organiser.ensName,
      fromAddress: organiser.payoutAddress,
      txHash: body.txHash?.trim() ?? "",
      amountUsd: checked.amountUsd,
    });
    const treasuryBalance = await fetchLiveWalletBalance(chain.treasury);
    return NextResponse.json({
      source: "live",
      fund,
      creditedUsd: checked.amountUsd,
      treasury: {
        address: chain.treasury,
        token: treasuryBalance.token
          ? {
              symbol: treasuryBalance.token.symbol,
              decimals: treasuryBalance.token.decimals,
              formatted: treasuryBalance.token.formatted,
              raw: treasuryBalance.token.raw,
            }
          : null,
        source: treasuryBalance.source,
        error: treasuryBalance.error,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to credit deposit";
    console.error("[api/organiser/fund] post failed", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
