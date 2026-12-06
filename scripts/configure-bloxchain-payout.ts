/**
 * Grants AGENT_REQUESTER on the minted Sepolia account.
 * Owner signs. Broadcaster submits. Does not print private keys.
 *
 * Run: npx --yes tsx scripts/configure-bloxchain-payout.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { isAddress, type Address, type Hex } from "viem";
import { configurePayoutAgent } from "@/lib/bloxchain/configure-payout";

/**
 * Reads a 32-byte private key from env.
 * Inputs: env name. Output: hex key. Errors: throws when missing or malformed.
 */
function readPrivateKey(name: string): Hex {
  const raw = process.env[name]?.trim() ?? "";
  if (!raw) throw new Error(`Set ${name} in .env`);
  const pk = (raw.startsWith("0x") ? raw : `0x${raw}`) as Hex;
  if (!/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error(`${name} must be a 32-byte hex private key`);
  }
  return pk;
}

/**
 * Reads the payout token when one is configured.
 * Inputs: env. Output: address or undefined. Errors: throws when the value is not an address.
 */
function readToken(): Address | undefined {
  const raw = (
    process.env.PAYOUT_TOKEN_ADDRESS ||
    process.env.NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS ||
    ""
  ).trim();
  if (!raw || raw.startsWith("#")) return undefined;
  if (!isAddress(raw)) throw new Error("Payout token is not an address");
  return raw;
}

/**
 * Configures the agent role and prints explorer links.
 * Inputs: env. Output: stdout. Errors: exit 1.
 */
async function main(): Promise<void> {
  const rpcUrl = process.env.SEPOLIA_RPC_URL?.trim() ?? "";
  const account = process.env.BLOXCHAIN_ACCOUNT_ADDRESS?.trim() ?? "";
  if (!rpcUrl) throw new Error("SEPOLIA_RPC_URL is not set");
  if (!isAddress(account)) throw new Error("BLOXCHAIN_ACCOUNT_ADDRESS is not set");

  const result = await configurePayoutAgent({
    ownerPrivateKey: readPrivateKey("OWNER_PRIVATE_KEY"),
    agentPrivateKey: readPrivateKey("BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY"),
    broadcasterPrivateKey: readPrivateKey("BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY"),
    accountAddress: account,
    rpcUrl,
    payoutToken: readToken(),
  });

  console.log("AGENT_REQUESTER configured");
  console.log(`Account:     ${result.accountAddress}`);
  console.log(`Agent:       ${result.agent}`);
  console.log(`Broadcaster: ${result.broadcaster}`);
  console.log(`Role hash:   ${result.roleHash}`);
  if (result.gasTxHash) {
    console.log(`Gas top-up:  https://sepolia.etherscan.io/tx/${result.gasTxHash}`);
  }
  console.log(
    result.roleTxHash
      ? `Role tx:     https://sepolia.etherscan.io/tx/${result.roleTxHash}`
      : "Role tx:     already granted",
  );
  console.log(
    result.whitelistTxHash
      ? `Token allow: https://sepolia.etherscan.io/tx/${result.whitelistTxHash}`
      : "Token allow: skipped or already listed",
  );
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
