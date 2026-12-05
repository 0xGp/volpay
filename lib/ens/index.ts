/**
 * ENS domain: Sepolia resolve + org payee generation.
 */
export {
  getSepoliaRpcUrl,
  isEnsLive,
  SEPOLIA_UNIVERSAL_RESOLVER,
} from "@/lib/ens/config";
export {
  generateAndResolvePayeeEns,
  isHexAddress,
  normaliseAddress,
  resolveEnsName,
  type EnsResolveResult,
} from "@/lib/ens/resolve";
