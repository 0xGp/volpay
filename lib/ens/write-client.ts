/**
 * Browser write of ENSv2 Permissioned Resolver addr records (EIP-1193 + viem).
 * Organiser wallet signs — no server private key.
 */

import {
  createWalletClient,
  custom,
  encodeFunctionData,
  toHex,
  type Address,
  type Hex,
} from "viem";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
import {
  connectBrowserWallet,
  ensureSepoliaChain,
  hasBrowserWallet,
} from "@/lib/wallet/connect-client";

/** Minimal Permissioned Resolver setAddress ABI. */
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

export interface SetSubnameAddrResult {
  ensName: string;
  resolver: string;
  payoutAddress: string;
  txHash: Hex;
}

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

/**
 * Reads window.ethereum. Inputs: none. Output: provider or null. Errors: none.
 */
function getEthereum(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { ethereum?: EthereumProvider }).ethereum ?? null;
}

/**
 * Writes coin-type-60 addr for a full ENS subname via the parent's Permissioned Resolver.
 * Inputs: ens name, payout address, resolver contract. Output: tx hash.
 * Errors: throws when no wallet, wrong chain, or user rejects.
 */
export async function setSubnameAddrOnchain(input: {
  ensName: string;
  payoutAddress: string;
  resolverAddress: string;
}): Promise<SetSubnameAddrResult> {
  if (!hasBrowserWallet()) {
    throw new Error("Connect a Sepolia wallet (organiser) to write the ENS record");
  }
  const eth = getEthereum();
  if (!eth) {
    throw new Error("No browser wallet found");
  }

  await ensureSepoliaChain();
  const wallet = await connectBrowserWallet();
  const ensName = normalize(input.ensName.trim());
  const payout = input.payoutAddress.trim().toLowerCase() as Address;
  const resolver = input.resolverAddress.trim() as Address;
  if (!/^0x[0-9a-f]{40}$/.test(payout)) {
    throw new Error("Invalid payout address");
  }
  if (!/^0x[0-9a-fA-F]{40}$/.test(resolver)) {
    throw new Error("Invalid resolver address");
  }

  const dnsName = toHex(packetToBytes(ensName));
  const data = encodeFunctionData({
    abi: permissionedResolverAbi,
    functionName: "setAddress",
    args: [dnsName, BigInt(60), payout],
  });

  const client = createWalletClient({
    chain: sepolia,
    transport: custom(eth),
    account: wallet.address as Address,
  });

  const txHash = await client.sendTransaction({
    account: wallet.address as Address,
    chain: sepolia,
    to: resolver,
    data,
  });

  return {
    ensName,
    resolver,
    payoutAddress: payout,
    txHash,
  };
}
