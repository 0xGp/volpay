/**
 * Deploys a Sepolia BasicAccount via official BasicFactory (research 08 / Bloxchain docs).
 *
 * Required env (never commit values):
 *   SEPOLIA_RPC_URL
 *   OWNER_PRIVATE_KEY          — organiser EOA (becomes Owner; must fund gas)
 *   BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY — or BLOXCHAIN_BROADCASTER_ADDRESS
 *   BLOXCHAIN_RECOVERY_PRIVATE_KEY — or BLOXCHAIN_RECOVERY_ADDRESS
 *
 * Optional:
 *   BLOXCHAIN_CLONE_INDEX=0
 *
 * Run: npx --yes tsx scripts/deploy-bloxchain-account.ts
 *
 * Prints account address + explorer link. Does not print private keys.
 * Writes BLOXCHAIN_ACCOUNT_ADDRESS into .env when present (local only).
 */
import { config } from "dotenv";
config({ path: ".env" });

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { isAddress, type Address, type Hex } from "viem";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { mintBasicAccountOnSepolia } from "@/lib/bloxchain/mint-account";
import { getSepoliaRpcUrl } from "@/lib/ens/config";

/**
 * Normalizes a private key env value to 0x-hex.
 * Inputs: raw env string. Output: Hex. Errors: throws when missing/invalid.
 */
function readPrivateKey(name: string): Hex {
  const raw = process.env[name]?.trim() ?? "";
  if (!raw) throw new Error(`Set ${name} in .env (never commit it)`);
  const pk = (raw.startsWith("0x") ? raw : `0x${raw}`) as Hex;
  if (!/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error(`${name} must be a 32-byte hex private key`);
  }
  return pk;
}

/**
 * Resolves an address from ADDRESS env or derives it from a PRIVATE_KEY env.
 * Inputs: address env name, optional key env name. Output: Address. Errors: throws.
 */
function readAddressOrFromKey(
  addressEnv: string,
  keyEnv: string,
): Address {
  const addr = process.env[addressEnv]?.trim();
  if (addr) {
    if (!isAddress(addr)) throw new Error(`${addressEnv} is not a valid address`);
    return addr as Address;
  }
  const key = process.env[keyEnv]?.trim();
  if (!key) {
    throw new Error(
      `Set ${addressEnv} or ${keyEnv} in .env (Broadcaster/Recovery must differ from Owner)`,
    );
  }
  const pk = (key.startsWith("0x") ? key : `0x${key}`) as Hex;
  return privateKeyToAccount(pk).address;
}

/**
 * Upserts a KEY=value line in local .env without printing secrets.
 * Inputs: key, value. Output: none. Errors: throws on IO failure.
 */
function upsertEnv(key: string, value: string): void {
  const path = resolve(process.cwd(), ".env");
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch {
    text = "";
  }
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  const next = re.test(text) ? text.replace(re, line) : `${text.trimEnd()}\n${line}\n`;
  writeFileSync(path, next, "utf8");
}

/**
 * Deploys BasicAccount and records the address locally.
 * Inputs: env. Output: stdout summary. Errors: exit 1.
 */
async function main(): Promise<void> {
  const rpcUrl = getSepoliaRpcUrl();
  if (!rpcUrl) throw new Error("SEPOLIA_RPC_URL is not set");

  const ownerPrivateKey = readPrivateKey("OWNER_PRIVATE_KEY");
  const owner = privateKeyToAccount(ownerPrivateKey).address;

  // Ensure helper role keys exist locally (generated once; never logged).
  if (!process.env.BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY?.trim()) {
    upsertEnv("BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY", generatePrivateKey());
    config({ path: ".env", override: true });
  }
  if (!process.env.BLOXCHAIN_RECOVERY_PRIVATE_KEY?.trim()) {
    upsertEnv("BLOXCHAIN_RECOVERY_PRIVATE_KEY", generatePrivateKey());
    config({ path: ".env", override: true });
  }
  if (!process.env.BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY?.trim()) {
    upsertEnv("BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY", generatePrivateKey());
    config({ path: ".env", override: true });
  }

  const broadcaster = readAddressOrFromKey(
    "BLOXCHAIN_BROADCASTER_ADDRESS",
    "BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY",
  );
  const recovery = readAddressOrFromKey(
    "BLOXCHAIN_RECOVERY_ADDRESS",
    "BLOXCHAIN_RECOVERY_PRIVATE_KEY",
  );
  const agent = privateKeyToAccount(
    readPrivateKey("BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY"),
  ).address;

  const index = BigInt(process.env.BLOXCHAIN_CLONE_INDEX?.trim() || "0");

  console.log("Minting BasicAccount on Sepolia…");
  console.log(`Owner (minter): ${owner}`);
  console.log(`Broadcaster:    ${broadcaster}`);
  console.log(`Recovery:       ${recovery}`);
  console.log(`Agent signer:   ${agent} (configure AGENT_REQUESTER after mint)`);

  const minted = await mintBasicAccountOnSepolia({
    ownerPrivateKey,
    broadcaster,
    recovery,
    rpcUrl,
    index,
  });

  upsertEnv("BLOXCHAIN_ACCOUNT_ADDRESS", minted.accountAddress);
  upsertEnv("NEXT_PUBLIC_BLOXCHAIN_ACCOUNT_ADDRESS", minted.accountAddress);

  console.log("Minted");
  console.log(`Account:  ${minted.accountAddress}`);
  console.log(`Factory:  ${minted.factoryAddress}`);
  console.log(`Tx:       ${minted.explorerUrl}`);
  console.log(
    `Platform: https://bloxchain.app/workspace/11155111/${minted.accountAddress}`,
  );
  process.exit(0);
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
