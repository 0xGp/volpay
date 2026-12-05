/**
 * Browser wallet connect (EIP-1193). No wagmi — organiser links the address to ENS.
 */

const WALLET_STORAGE_KEY = "volpay.wallet.session";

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
 * Asks the browser wallet for accounts and returns the first address.
 * Inputs: none. Output: connected wallet. Errors: throws when no provider or user rejects.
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
  let chainId: number | null = null;
  try {
    const raw = (await eth.request({ method: "eth_chainId" })) as string;
    chainId = Number.parseInt(raw, 16);
  } catch {
    chainId = null;
  }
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
 * Persists the connected wallet address for this browser tab session.
 * Inputs: connected wallet. Output: none. Errors: none.
 */
export function rememberWalletSession(wallet: ConnectedWallet): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(wallet));
  } catch {
    // private mode
  }
}

/**
 * Reads the remembered wallet for this tab, if any.
 * Inputs: none. Output: wallet or null. Errors: none.
 */
export function readWalletSession(): ConnectedWallet | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WALLET_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<ConnectedWallet>;
    const address = data.address?.trim().toLowerCase();
    if (!address || !/^0x[0-9a-f]{40}$/.test(address)) return null;
    return {
      address,
      chainId: typeof data.chainId === "number" ? data.chainId : null,
    };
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
    window.sessionStorage.removeItem(WALLET_STORAGE_KEY);
  } catch {
    // private mode
  }
}
