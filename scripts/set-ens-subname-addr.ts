/**
 * Writes an on-chain ETH addr record for an ENSv2 subname on the parent Permissioned Resolver.
 *
 * Example (Sepolia):
 *   ENS_OWNER_PRIVATE_KEY=0x… npx --yes tsx scripts/set-ens-subname-addr.ts 0xgp.volpay.eth
 *   ENS_OWNER_PRIVATE_KEY=0x… npx --yes tsx scripts/set-ens-subname-addr.ts 0xgp.volpay.eth 0xafce…
 *
 * The key must control roles on volpay.eth's Permissioned Resolver (usually the parent owner).
 * Never log or commit the private key.
 */
import { config } from "dotenv";
config({ path: ".env" });

import {
  createPublicClient,
  createWalletClient,
  http,
  isAddress,
  toHex,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
import { getSepoliaRpcUrl } from "@/lib/ens/config";
import { resolveEnsName } from "@/lib/ens/resolve";

/** Minimal Permissioned Resolver write ABI (ENSv2). */
const permissionedResolverAbi = [
  {
    type: "function",
    name: "setAddress",
    stateMutability: "nonpayable",
    inputs: [
      { name: "name", type: "bytes" },
      { name: "coinType", type: "uint256" },
      { name: "addressBytes", type: "bytes" },
    ],
    outputs: [],
  },
] as const;

/**
 * Reads ENS_OWNER_PRIVATE_KEY (or OWNER_PRIVATE_KEY) without logging it.
 * Inputs: process.env. Output: 0x-prefixed key. Errors: throws when missing/invalid.
 */
function readOwnerPrivateKey(): Hex {
  const raw =
    process.env.ENS_OWNER_PRIVATE_KEY?.trim() ||
    process.env.OWNER_PRIVATE_KEY?.trim() ||
    "";
  if (!raw) {
    throw new Error(
      "Set ENS_OWNER_PRIVATE_KEY in .env to the Sepolia wallet that owns volpay.eth (never commit it)",
    );
  }
  const pk = (raw.startsWith("0x") ? raw : `0x${raw}`) as Hex;
  if (!/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error("ENS_OWNER_PRIVATE_KEY must be a 32-byte hex private key");
  }
  return pk;
}

/**
 * Sets coin-type-60 addr for a full ENS name via the parent's Permissioned Resolver.
 * Inputs: ens name, optional target address (defaults to volpay.eth addr).
 * Output: tx hash + post-resolve address. Errors: throws on missing RPC/key/resolver.
 */
async function main(): Promise<void> {
  const ensName = normalize((process.argv[2] || "0xgp.volpay.eth").trim());
  const addrArg = process.argv[3]?.trim();

  const rpc = getSepoliaRpcUrl();
  if (!rpc) throw new Error("SEPOLIA_RPC_URL is not set");

  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(rpc, { timeout: 30_000 }),
  });

  const parent = await resolveEnsName("volpay.eth");
  if (!parent.address) {
    throw new Error("volpay.eth does not resolve on Sepolia — register the parent first");
  }

  let target: Address;
  if (addrArg) {
    if (!isAddress(addrArg)) throw new Error(`Invalid address: ${addrArg}`);
    target = addrArg as Address;
  } else {
    target = parent.address as Address;
  }

  const resolver = await publicClient.getEnsResolver({ name: ensName });
  if (!resolver) {
    throw new Error(`No resolver found for ${ensName} (parent must point at Permissioned Resolver)`);
  }

  const before = await resolveEnsName(ensName);
  console.log(`name: ${ensName}`);
  console.log(`resolver: ${resolver}`);
  console.log(`target addr: ${target}`);
  console.log(`before resolve: ${before.address ?? "null"}`);

  const account = privateKeyToAccount(readOwnerPrivateKey());
  console.log(`signer: ${account.address}`);

  const wallet = createWalletClient({
    account,
    chain: sepolia,
    transport: http(rpc, { timeout: 60_000 }),
  });

  const dnsName = toHex(packetToBytes(ensName));
  // 20-byte ETH address as bytes (ENSIP-1 / coin type 60).
  const addressBytes = target.toLowerCase() as Hex;

  const hash = await wallet.writeContract({
    address: resolver,
    abi: permissionedResolverAbi,
    functionName: "setAddress",
    args: [dnsName, BigInt(60), addressBytes],
    chain: sepolia,
    account,
  });
  console.log(`tx: ${hash}`);
  console.log(`explorer: https://sepolia.etherscan.io/tx/${hash}`);

  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`status: ${receipt.status} · block ${receipt.blockNumber}`);

  // Brief settle for Universal Resolver indexing.
  await new Promise((r) => setTimeout(r, 2000));
  const after = await resolveEnsName(ensName);
  console.log(`after resolve: ${after.address ?? "null"}`);
  if (after.address?.toLowerCase() === target.toLowerCase()) {
    console.log("VERIFIED: on-chain resolve matches target");
  } else {
    console.log("INCONCLUSIVE: tx mined but resolve not yet matching — re-check in a few seconds");
  }
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
