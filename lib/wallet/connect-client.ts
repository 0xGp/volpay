/**
 * Browser wallet connect (EIP-1193). No wagmi — organiser links the address to ENS.
 */

const WALLET_STORAGE_KEY = "volpay.wallet.session";

/** Sepolia chain id used for ENS + Bloxchain MVP. */
export const SEPOLIA_CHAIN_ID = 11155111;

/** Hex chain id for wallet_switchEthereumChain. */
export const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7";

export interface ConnectedWallet {
  address: string;
  chainId: number | null;
}

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

/**
 * Reads window.ethereum when present.
 * Inputs: none. Output: provider or null. Errors: none.
 */
function getEthereum(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  const eth = (window as unknown as { ethereum?: EthereumProvider }).ethereum;
  return eth ?? null;
}

/**
 * Reads the current chain id from the browser wallet.
 * Inputs: ethereum provider. Output: decimal chain id or null. Errors: none.
 */
async function readChainId(eth: EthereumProvider): Promise<number | null> {
  try {
    const raw = (await eth.request({ method: "eth_chainId" })) as string;
    return Number.parseInt(raw, 16);
  } catch {
    return null;
  }
}

/**
 * Adds Sepolia to the wallet when missing (EIP-3085).
 * Inputs: ethereum provider. Output: none. Errors: throws when the wallet rejects.
 */
async function addSepoliaChain(eth: EthereumProvider): Promise<void> {
  await eth.request({
    method: "wallet_addEthereumChain",
    params: [
      {
        chainId: SEPOLIA_CHAIN_ID_HEX,
        chainName: "Sepolia",
        nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
        rpcUrls: ["https://rpc.sepolia.org"],
        blockExplorerUrls: ["https://sepolia.etherscan.io"],
      },
    ],
  });
}

/**
 * Switches the browser wallet to Sepolia, adding the chain if needed.
 * Inputs: none (uses window.ethereum). Output: resulting chain id.
 * Errors: throws when no wallet or user rejects the switch.
 */
export async function ensureSepoliaChain(): Promise<number> {
  const eth = getEthereum();
  if (!eth) {
    throw new Error("No browser wallet found. Install MetaMask or a Sepolia wallet.");
  }
  let chainId = await readChainId(eth);
  if (chainId === SEPOLIA_CHAIN_ID) return SEPOLIA_CHAIN_ID;

  try {
    await eth.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
    });
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? Number((err as { code: unknown }).code)
        : null;
    // 4902 = unrecognized chain — add then switch.
    if (code === 4902) {
      await addSepoliaChain(eth);
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      });
    } else {
      throw err instanceof Error
        ? err
        : new Error("Could not switch wallet to Sepolia");
    }
  }

  chainId = await readChainId(eth);
  if (chainId !== SEPOLIA_CHAIN_ID) {
    throw new Error("Wallet is not on Sepolia after switch");
  }
  return SEPOLIA_CHAIN_ID;
}

/**
 * Asks the browser wallet for accounts, switches to Sepolia, returns the address.
 * Inputs: none. Output: connected wallet on Sepolia.
 * Errors: throws when no provider, user rejects, or Sepolia switch fails.
 */
export async function connectBrowserWallet(): Promise<ConnectedWallet> {
  const eth = getEthereum();
  if (!eth) {
    throw new Error("No browser wallet found. Install MetaMask or a Sepolia wallet.");
  }
  const accounts = (await eth.request({
    method: "eth_requestAccounts",
  })) as string[];
  const address = accounts[0]?.trim().toLowerCase();
  if (!address || !/^0x[0-9a-f]{40}$/.test(address)) {
    throw new Error("Wallet did not return an address");
  }

  const chainId = await ensureSepoliaChain();
  const connected = { address, chainId };
  rememberWalletSession(connected);
  return connected;
}

/**
 * Whether a browser wallet is available.
 * Inputs: none. Output: boolean. Errors: none.
 */
export function hasBrowserWallet(): boolean {
  return Boolean(getEthereum());
}

/**
 * Persists the connected wallet across visits (localStorage).
 * Source of truth for payout is still Postgres via /api/identity/link.
 * Inputs: connected wallet. Output: none. Errors: none.
 */
export function rememberWalletSession(wallet: ConnectedWallet): void {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify(wallet);
  try {
    window.localStorage.setItem(WALLET_STORAGE_KEY, payload);
  } catch {
    // private mode / quota
  }
  try {
    // Drop legacy session-only copy so we do not read a stale tab wallet.
    window.sessionStorage.removeItem(WALLET_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Reads the remembered wallet (localStorage, then legacy sessionStorage).
 * Inputs: none. Output: wallet or null. Errors: none.
 */
export function readWalletSession(): ConnectedWallet | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(WALLET_STORAGE_KEY) ??
      window.sessionStorage.getItem(WALLET_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<ConnectedWallet>;
    const address = data.address?.trim().toLowerCase();
    if (!address || !/^0x[0-9a-f]{40}$/.test(address)) return null;
    const wallet = {
      address,
      chainId: typeof data.chainId === "number" ? data.chainId : null,
    };
    // Migrate legacy sessionStorage → localStorage once.
    if (!window.localStorage.getItem(WALLET_STORAGE_KEY)) {
      rememberWalletSession(wallet);
    }
    return wallet;
  } catch {
    return null;
  }
}

/**
 * Clears the remembered wallet (profile logout). Does not touch on-chain ENS.
 * Inputs: none. Output: none. Errors: none.
 */
export function clearWalletSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WALLET_STORAGE_KEY);
  } catch {
    // private mode
  }
  try {
    window.sessionStorage.removeItem(WALLET_STORAGE_KEY);
  } catch {
    // private mode
  }
}
