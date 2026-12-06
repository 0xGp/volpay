/**
 * Read-only Sepolia BasicAccount status (no private keys required).
 *
 * Requires:
 *   SEPOLIA_RPC_URL
 *   BLOXCHAIN_ACCOUNT_ADDRESS
 *
 * Run: npx --yes tsx scripts/read-bloxchain-account.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { createPublicClient, http, isAddress, type Address } from "viem";
import { sepolia } from "viem/chains";
import { getSepoliaRpcUrl } from "@/lib/ens/config";

/**
 * Prints Owner / Broadcaster / Recovery / time lock for the configured account.
 * Inputs: env. Output: stdout. Errors: exit 1.
 */
async function main(): Promise<void> {
  const rpcUrl = getSepoliaRpcUrl();
  if (!rpcUrl) throw new Error("SEPOLIA_RPC_URL is not set");

  const raw = process.env.BLOXCHAIN_ACCOUNT_ADDRESS?.trim() ?? "";
  if (!raw || !isAddress(raw)) {
    throw new Error(
      "Set BLOXCHAIN_ACCOUNT_ADDRESS (run scripts/deploy-bloxchain-account.ts first)",
    );
  }
  const accountAddress = raw as Address;

  const { SecureOwnable } = await import("@bloxchain/sdk");
  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(rpcUrl, { timeout: 30_000 }),
  });
  const ownable = new SecureOwnable(
    publicClient,
    undefined,
    accountAddress,
    sepolia,
  );

  const [owner, recovery, broadcasters, timeLock] = await Promise.all([
    ownable.owner(),
    ownable.getRecovery(),
    ownable.getBroadcasters(),
    ownable.getTimeLockPeriodSec(),
  ]);

  console.log(`Account:      ${accountAddress}`);
  console.log(`Owner:        ${owner}`);
  console.log(`Recovery:     ${recovery}`);
  console.log(`Broadcasters: ${broadcasters.join(", ") || "(none)"}`);
  console.log(`Time lock:    ${timeLock.toString()} sec`);
  console.log(
    `Platform:     https://bloxchain.app/workspace/11155111/${accountAddress}`,
  );
  process.exit(0);
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
