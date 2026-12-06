/**
 * ENS Sepolia config from env. Never logs secrets.
 */

/** Sepolia Universal Resolver (ENS docs deployments). */
export const SEPOLIA_UNIVERSAL_RESOLVER =
  "0xE4Orac5BF8e96baD96145BD32B3FC47107117950" as const;

/**
 * Reads the Sepolia RPC URL for live ENS resolve.
 * Inputs: process.env.SEPOLIA_RPC_URL. Output: URL or null. Errors: none.
 */
export function getSepoliaRpcUrl(): string | null {
  const url = process.env.SEPOLIA_RPC_URL?.trim();
  return url && url.length > 0 ? url : null;
}

/**
 * Whether live ENS resolve can run (RPC present).
 * Inputs: env. Output: boolean. Errors: none.
 */
export function isEnsLive(): boolean {
  return Boolean(getSepoliaRpcUrl());
}
