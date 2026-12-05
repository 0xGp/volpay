import { NextResponse } from "next/server";
import { fetchLiveWalletBalance } from "@/lib/wallet/balance";

/**
 * GET /api/wallet/balance?address=0x… — live Sepolia ETH (+ payout token) balance.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address")?.trim();
  if (!address) {
    return NextResponse.json({ error: "address is required" }, { status: 400 });
  }
  try {
    const balance = await fetchLiveWalletBalance(address);
    return NextResponse.json(balance);
  } catch (err) {
    console.error(
      "[api/wallet/balance] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load balance" }, { status: 500 });
  }
}
