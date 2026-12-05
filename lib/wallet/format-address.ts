/**
 * Truncates a 0x address for profile chrome.
 * Inputs: address string. Output: `0x1234…abcd` or empty when invalid. Errors: none.
 */
export function truncateAddress(address: string | null | undefined): string {
  const a = address?.trim() ?? "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}
