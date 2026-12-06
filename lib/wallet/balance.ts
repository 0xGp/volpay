/**
 * Live Sepolia wallet balances (ETH + optional payout ERC-20).
 */
import {
  createPublicClient,
  formatEther,
  formatUnits,
  http,
  type Address,
} from "viem";
import { sepolia } from "viem/chains";
import { getSepoliaRpcUrl } from "@/lib/ens/config";

const erc20BalanceOfAbi = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
] as const;

export interface LiveWalletBalance {
  address: string;
  eth: string;
  ethWei: string;
  token: {
    address: string;
    symbol: string;
    decimals: number;
    formatted: string;
    raw: string;
  } | null;
  source: "live" | "unavailable";
  error?: string;
}

/**
 * Builds a Sepolia public client when RPC is set.
 */
function getClient() {
  const rpc = getSepoliaRpcUrl();
  if (!rpc) return null;
  return createPublicClient({
    chain: sepolia,
    transport: http(rpc, { timeout: 12_000 }),
  });
}

/**
 * Normalises a wallet address.
 */
export function normaliseWalletAddress(
  value: string | null | undefined,
): Address | null {
  const v = value?.trim().toLowerCase() ?? "";
  return /^0x[0-9a-f]{40}$/.test(v) ? (v as Address) : null;
}

/**
 * Reads the optional payout token address from env.
 */
export function getPayoutTokenAddress(): Address | null {
  return normaliseWalletAddress(
    process.env.NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS ??
      process.env.PAYOUT_TOKEN_ADDRESS,
  );
}

/**
 * Fetches live ETH (+ optional ERC-20) balance for a Sepolia wallet.
 * Inputs: address. Output: formatted balances. Errors: unavailable result, not thrown.
 */
export async function fetchLiveWalletBalance(
  addressRaw: string,
): Promise<LiveWalletBalance> {
  const address = normaliseWalletAddress(addressRaw);
  if (!address) {
    return {
      address: addressRaw,
      eth: "0",
      ethWei: "0",
      token: null,
      source: "unavailable",
      error: "Invalid wallet address",
    };
  }
  const client = getClient();
  if (!client) {
    return {
      address,
      eth: "0",
      ethWei: "0",
      token: null,
      source: "unavailable",
      error: "SEPOLIA_RPC_URL is not set",
    };
  }
  try {
    const wei = await client.getBalance({ address });
    const tokenAddr = getPayoutTokenAddress();
    let token: LiveWalletBalance["token"] = null;
    if (tokenAddr) {
      try {
        const [raw, decimals, symbol] = await Promise.all([
          client.readContract({
            address: tokenAddr,
            abi: erc20BalanceOfAbi,
            functionName: "balanceOf",
            args: [address],
          }),
          client.readContract({
            address: tokenAddr,
            abi: erc20BalanceOfAbi,
            functionName: "decimals",
          }),
          client.readContract({
            address: tokenAddr,
            abi: erc20BalanceOfAbi,
            functionName: "symbol",
          }),
        ]);
        token = {
          address: tokenAddr,
          symbol: String(symbol),
          decimals: Number(decimals),
          formatted: formatUnits(raw, Number(decimals)),
          raw: raw.toString(),
        };
      } catch {
        token = null;
      }
    }
    return {
      address,
      eth: formatEther(wei),
      ethWei: wei.toString(),
      token,
      source: "live",
    };
  } catch (err) {
    return {
      address,
      eth: "0",
      ethWei: "0",
      token: null,
      source: "unavailable",
      error: err instanceof Error ? err.message : "Balance fetch failed",
    };
  }
}
