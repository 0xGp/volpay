/**
 * Live ENSv2 / ENS resolve on Sepolia via viem Universal Resolver.
 */
import { createPublicClient, http, type Address, type Hex } from "viem";
import { sepolia } from "viem/chains";
import { getSepoliaRpcUrl, isEnsLive } from "@/lib/ens/config";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";

export interface EnsResolveResult {
  name: string;
  address: string | null;
  source: "live" | "unavailable";
  error?: string;
}

/**
 * Builds a Sepolia public client when RPC is configured.
 * Inputs: none. Output: client or null. Errors: none.
 */
function getSepoliaClient() {
  const rpc = getSepoliaRpcUrl();
  if (!rpc) return null;
  return createPublicClient({
    chain: sepolia,
    transport: http(rpc, { timeout: 12_000 }),
  });
}

/**
 * Normalises a 0x address to lowercase checksum-ready hex.
 * Inputs: raw address. Output: lowercase 0x… or null. Errors: none.
 */
export function normaliseAddress(value: string | null | undefined): string | null {
  const v = value?.trim().toLowerCase() ?? "";
  return /^0x[0-9a-f]{40}$/.test(v) ? v : null;
}

/**
 * Resolves an ENS name to an address on Sepolia.
 * Inputs: ENS name. Output: address or null with source. Errors: none — failures return unavailable.
 */
export async function resolveEnsName(name: string): Promise<EnsResolveResult> {
  const normalised = name.trim().toLowerCase();
  if (!normalised.includes(".")) {
    return {
      name: normalised,
      address: null,
      source: "unavailable",
      error: "Not a valid ENS name",
    };
  }
  if (!isEnsLive()) {
    return {
      name: normalised,
      address: null,
      source: "unavailable",
      error: "SEPOLIA_RPC_URL is not set",
    };
  }
  const client = getSepoliaClient();
  if (!client) {
    return {
      name: normalised,
      address: null,
      source: "unavailable",
      error: "Sepolia client unavailable",
    };
  }
  try {
    const address = await client.getEnsAddress({ name: normalised });
    return {
      name: normalised,
      address: normaliseAddress(address as Address | null),
      source: "live",
    };
  } catch (err) {
    return {
      name: normalised,
      address: null,
      source: "live",
      error: err instanceof Error ? err.message : "ENS resolve failed",
    };
  }
}

/**
 * Generates the org ENSv2 payee for a GitHub login and optionally resolves it.
 * Inputs: GitHub login. Output: generated name + live address if any. Errors: none.
 */
export async function generateAndResolvePayeeEns(githubLogin: string): Promise<{
  ensName: string;
  resolve: EnsResolveResult;
}> {
  const ensName = payeeEnsFromGithubLogin(githubLogin);
  const resolve = await resolveEnsName(ensName);
  return { ensName, resolve };
}

/**
 * Whether a hex string looks like a wallet address.
 * Inputs: value. Output: boolean. Errors: none.
 */
export function isHexAddress(value: string): value is Hex {
  return /^0x[0-9a-fA-F]{40}$/.test(value.trim());
}

/**
 * Looks up the Permissioned Resolver address for an ENS name on Sepolia.
 * Inputs: ENS name. Output: resolver address or null. Errors: none — failures return null.
 */
export async function getEnsResolverAddress(
  name: string,
): Promise<string | null> {
  const normalised = name.trim().toLowerCase();
  if (!normalised.includes(".") || !isEnsLive()) return null;
  const client = getSepoliaClient();
  if (!client) return null;
  try {
    const resolver = await client.getEnsResolver({ name: normalised });
    return resolver ? normaliseAddress(resolver) : null;
  } catch {
    return null;
  }
}

export interface EnsReverseResult {
  address: string;
  name: string | null;
  source: "live" | "unavailable";
  error?: string;
}

/**
 * Reverse-resolves a Sepolia wallet to its primary ENS name (if any).
 * Inputs: 0x address. Output: name or null with source. Errors: none — failures return unavailable.
 */
export async function lookupEnsNameForAddress(
  address: string,
): Promise<EnsReverseResult> {
  const normalised = normaliseAddress(address);
  if (!normalised) {
    return {
      address: address.trim().toLowerCase(),
      name: null,
      source: "unavailable",
      error: "Not a valid address",
    };
  }
  if (!isEnsLive()) {
    return {
      address: normalised,
      name: null,
      source: "unavailable",
      error: "SEPOLIA_RPC_URL is not set",
    };
  }
  const client = getSepoliaClient();
  if (!client) {
    return {
      address: normalised,
      name: null,
      source: "unavailable",
      error: "Sepolia client unavailable",
    };
  }
  try {
    const name = await client.getEnsName({ address: normalised as Address });
    return {
      address: normalised,
      name: name?.trim().toLowerCase() || null,
      source: "live",
    };
  } catch (err) {
    return {
      address: normalised,
      name: null,
      source: "live",
      error: err instanceof Error ? err.message : "ENS reverse lookup failed",
    };
  }
}
